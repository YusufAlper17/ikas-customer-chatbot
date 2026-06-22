import { NextRequest, NextResponse } from 'next/server';
import { ChatOpenAI } from '@langchain/openai';
import {
  AIMessage,
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import { getUserFromRequest } from '@/lib/auth-helpers';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { config } from '@/globals/config';
import { buildSystemPrompt } from '@/lib/chatbot/agent-prompt';
import { ClientAction, PageContext } from '@/lib/storefront/client-actions';
import {
  executeSearchProducts,
  executeGetCampaigns,
  executeGetCustomerContext,
  executeManageCart,
  executeGetStoreContext,
  executeShowProductCards,
  executeNavigateStorefront,
  executeOpenCheckout,
  executeAddToStorefrontCart,
  executeGetPageContext,
  searchProductsTool,
  getCampaignsTool,
  getCustomerContextTool,
  manageCartTool,
  getStoreContextTool,
  showProductCardsTool,
  navigateStorefrontTool,
  openCheckoutTool,
  addToStorefrontCartTool,
  getPageContextTool,
  ToolCallResult,
} from '@/lib/chatbot/tools';

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function parseContentToString(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((item): item is { type: string; text: string } => item?.type === 'text' && typeof item.text === 'string')
      .map((item) => item.text.trim())
      .join('\n');
  }
  if (content && typeof content === 'object') {
    const obj = content as Record<string, unknown>;
    if (typeof obj.text === 'string') return obj.text.trim();
  }
  return String(content ?? '').trim();
}

function buildTools() {
  return [
    {
      type: 'function' as const,
      function: {
        name: searchProductsTool.name,
        description: searchProductsTool.description,
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            limit: { type: 'number', default: 100 },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: showProductCardsTool.name,
        description: showProductCardsTool.description,
        parameters: {
          type: 'object',
          properties: {
            productIds: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 5 },
          },
          required: ['productIds'],
        },
      },
    },
    {
      type: 'function' as const,
      function: { name: getCampaignsTool.name, description: getCampaignsTool.description, parameters: { type: 'object', properties: {} } },
    },
    {
      type: 'function' as const,
      function: {
        name: getStoreContextTool.name,
        description: getStoreContextTool.description,
        parameters: { type: 'object', properties: {} },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: navigateStorefrontTool.name,
        description: navigateStorefrontTool.description,
        parameters: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['openSearch', 'openProduct', 'openCart', 'openCheckout'] },
            query: { type: 'string' },
            slug: { type: 'string' },
          },
          required: ['action'],
        },
      },
    },
    {
      type: 'function' as const,
      function: { name: openCheckoutTool.name, description: openCheckoutTool.description, parameters: { type: 'object', properties: {} } },
    },
    {
      type: 'function' as const,
      function: {
        name: addToStorefrontCartTool.name,
        description: addToStorefrontCartTool.description,
        parameters: {
          type: 'object',
          properties: {
            variantId: { type: 'string' },
            quantity: { type: 'number', default: 1 },
            productSlug: { type: 'string' },
          },
          required: ['variantId'],
        },
      },
    },
    {
      type: 'function' as const,
      function: { name: getPageContextTool.name, description: getPageContextTool.description, parameters: { type: 'object', properties: {} } },
    },
    {
      type: 'function' as const,
      function: {
        name: manageCartTool.name,
        description: manageCartTool.description,
        parameters: { type: 'object', properties: { action: { type: 'string', enum: ['view'] } }, required: ['action'] },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: getCustomerContextTool.name,
        description: getCustomerContextTool.description,
        parameters: { type: 'object', properties: { customerId: { type: 'string' } } },
      },
    },
  ];
}

async function runTool(
  name: string,
  args: Record<string, unknown>,
  authToken: Awaited<ReturnType<typeof AuthTokenManager.get>>,
  storeName: string,
  pageContext?: PageContext,
): Promise<ToolCallResult> {
  switch (name) {
    case 'search_products':
      return executeSearchProducts(authToken!, (args.query as string) || undefined, (args.limit as number) || 100);
    case 'show_product_cards':
      return executeShowProductCards(authToken!, args.productIds as string[]);
    case 'get_campaigns':
      return executeGetCampaigns(authToken!);
    case 'get_store_context':
      return executeGetStoreContext(authToken!);
    case 'navigate_storefront':
      return executeNavigateStorefront(
        storeName,
        args.action as 'openSearch' | 'openProduct' | 'openCart' | 'openCheckout',
        args.query as string | undefined,
        args.slug as string | undefined,
      );
    case 'open_checkout':
      return executeOpenCheckout(storeName);
    case 'add_to_storefront_cart':
      return executeAddToStorefrontCart(args.variantId as string, (args.quantity as number) || 1, args.productSlug as string | undefined);
    case 'get_page_context':
      return executeGetPageContext(pageContext);
    case 'manage_cart':
      return executeManageCart(storeName);
    case 'get_customer_context':
      return executeGetCustomerContext(authToken!, args.customerId as string | undefined);
    default:
      return { toolName: name, result: { error: 'Bilinmeyen tool' }, uiType: 'text' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);
    let authorizedAppId: string | undefined;
    let authToken;

    if (user) {
      authorizedAppId = user.authorizedAppId;
      authToken = await AuthTokenManager.get(user.authorizedAppId);
    } else {
      const storefrontAppId = request.headers.get('x-authorized-app-id');
      if (storefrontAppId) {
        authorizedAppId = storefrontAppId;
        authToken = await AuthTokenManager.get(storefrontAppId);
      }
    }

    if (!authorizedAppId || !authToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateKey = `${authorizedAppId}:${request.headers.get('x-forwarded-for') || 'local'}`;
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const installation = await AppInstallationManager.get(authorizedAppId);
    const storeName = installation?.storeName || 'store';

    const body = await request.json();
    const { message, conversationHistory = [], pageContext } = body as {
      message: string;
      conversationHistory?: { role: string; content: string }[];
      pageContext?: PageContext;
    };

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (!config.deepseekApiKey) {
      return NextResponse.json({ error: 'AI provider not configured' }, { status: 500 });
    }

    const systemPrompt = buildSystemPrompt({ storeName, pageContext });

    const baseModel = new ChatOpenAI({
      model: config.deepseekModel,
      temperature: 0.7,
      apiKey: config.deepseekApiKey,
      configuration: { baseURL: config.deepseekBaseUrl },
    });
    const model = baseModel.bindTools(buildTools());

    const messages: BaseMessage[] = [
      new SystemMessage(systemPrompt),
      ...conversationHistory.map((msg) =>
        msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content),
      ),
      new HumanMessage(message),
    ];

    let uiData: unknown = null;
    let uiType = 'text';
    const clientActions: ClientAction[] = [];
    let finalMessage = '';

    const MAX_ITERATIONS = 6;
    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
      const aiMessage = await model.invoke(messages);
      messages.push(aiMessage);

      const toolCalls = aiMessage.tool_calls ?? [];
      if (toolCalls.length === 0) {
        finalMessage = parseContentToString(aiMessage.content);
        break;
      }

      for (const toolCall of toolCalls) {
        const toolResult = await runTool(
          toolCall.name,
          (toolCall.args as Record<string, unknown>) || {},
          authToken,
          storeName,
          pageContext,
        );

        if (toolResult.uiType && toolResult.uiType !== 'text') {
          uiType = toolResult.uiType;
          uiData = toolResult.data ?? uiData;
        }
        if (toolResult.clientActions?.length) {
          clientActions.push(...toolResult.clientActions);
        }

        const content =
          typeof toolResult.result === 'string'
            ? toolResult.result
            : JSON.stringify(toolResult.result, null, 2);
        messages.push(
          new ToolMessage({ content, tool_call_id: toolCall.id || `tool_${iteration}_${toolCall.name}` }),
        );
      }
    }

    if (!finalMessage) {
      const closing = await baseModel.invoke([
        ...messages,
        new HumanMessage('Yukarıdaki bilgilere dayanarak müşteriye kısa, samimi ve yönlendirici bir yanıt ver. Tool çağırma.'),
      ]);
      finalMessage = parseContentToString(closing.content);
    }

    if (!finalMessage && uiType === 'product_cards' && Array.isArray(uiData) && uiData.length > 0) {
      finalMessage = `Size ${uiData.length} güzel seçenek buldum, aşağıdan inceleyebilirsiniz.`;
    }

    return NextResponse.json({
      message: finalMessage || 'Size nasıl yardımcı olabilirim?',
      uiType,
      uiData,
      clientActions,
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    return NextResponse.json({ error: 'Chatbot yanıtı oluşturulurken bir hata oluştu' }, { status: 500 });
  }
}
