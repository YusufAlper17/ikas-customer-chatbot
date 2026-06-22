import { BaseGraphQLAPIClient, BaseGraphQLAPIClientOptions, APIResult } from '@ikas/admin-api-client';

export enum SalesChannelTypeEnum {
  ADMIN = "ADMIN",
  APP = "APP",
  B2B_STOREFRONT = "B2B_STOREFRONT",
  FACEBOOK = "FACEBOOK",
  GOOGLE = "GOOGLE",
  POS = "POS",
  STOREFRONT = "STOREFRONT",
  STOREFRONT_APP = "STOREFRONT_APP"
}

export enum StorefrontJSScriptContentTypeEnum {
  FILE = "FILE",
  SCRIPT = "SCRIPT"
}

export type CampaignTypeEnum = string;
export type StorefrontTypeEnum = SalesChannelTypeEnum;

export type CreateStorefrontJSScriptInput = {
  contentType: StorefrontJSScriptContentTypeEnum;
  fileName?: string;
  isHighPriority?: boolean;
  name: string;
  scriptContent: string;
  storefrontId: string;
}

export type PaginationInput = {
  limit?: number;
  page?: number;
}

export type StringFilterInput = {
  eq?: string;
  in?: Array<string>;
  ne?: string;
  nin?: Array<string>;
}

export type UpdateStorefrontJSScriptInput = {
  contentType?: StorefrontJSScriptContentTypeEnum;
  fileName?: string;
  id: string;
  isHighPriority?: boolean;
  name?: string;
  scriptContent?: string;
  storefrontId?: string;
}

export type GetMerchantQueryVariables = {}

export type GetMerchantQueryData = {
  id: string;
  email: string;
  storeName?: string;
}

export interface GetMerchantQuery {
  getMerchant: GetMerchantQueryData;
}

export type GetAuthorizedAppQueryVariables = {}

export type GetAuthorizedAppQueryData = {
  id: string;
  salesChannelId?: string;
}

export interface GetAuthorizedAppQuery {
  getAuthorizedApp: GetAuthorizedAppQueryData;
}

export type GetSalesChannelQueryVariables = {}

export type GetSalesChannelQueryData = {
  id: string;
  name: string;
  type: SalesChannelTypeEnum;
}

export interface GetSalesChannelQuery {
  getSalesChannel: GetSalesChannelQueryData;
}

export type ListStorefrontQueryVariables = {}

export type ListStorefrontQueryData = Array<{
  id: string;
  name: string;
  type: StorefrontTypeEnum;
  salesChannelId: string;
  domains?: Array<{
  name: string;
}>;
}>

export interface ListStorefrontQuery {
  listStorefront: ListStorefrontQueryData;
}

export type ListSalesChannelQueryVariables = {}

export type ListSalesChannelQueryData = Array<{
  id: string;
  name: string;
  type: SalesChannelTypeEnum;
}>

export interface ListSalesChannelQuery {
  listSalesChannel: ListSalesChannelQueryData;
}

export type ListProductBrandQueryVariables = {
  search?: string;
}

export type ListProductBrandQueryData = Array<{
  id: string;
  name: string;
  description?: string;
  metaData?: {
  slug: string;
};
}>

export interface ListProductBrandQuery {
  listProductBrand: ListProductBrandQueryData;
}

export type ListProductQueryVariables = {
  id?: StringFilterInput;
  search?: string;
  pagination?: PaginationInput;
}

export type ListProductQueryData = {
  count: number;
  data: Array<{
  id: string;
  name: string;
  description?: string;
  shortDescription?: string;
  metaData?: {
  id: string;
  slug: string;
};
  tags?: Array<{
  id: string;
  name: string;
}>;
  brand?: {
  id: string;
  name: string;
};
  categories?: Array<{
  id: string;
  name: string;
}>;
  variants: Array<{
  id: string;
  sku?: string;
  isActive: boolean;
  images?: Array<{
  imageId?: string;
  fileName?: string;
  isMain: boolean;
  order: number;
  isVideo?: boolean;
}>;
  prices: Array<{
  sellPrice: number;
  discountPrice?: number;
  buyPrice?: number;
  currencyCode?: string;
  currencySymbol?: string;
  priceListId?: string;
}>;
  attributes?: Array<{
  value?: string;
  productAttributeId?: string;
  productAttributeOptionId?: string;
  imageIds?: Array<string>;
}>;
  stocks?: Array<{
  stockCount: number;
  stockLocationId: string;
}>;
}>;
}>;
  hasNext: boolean;
  limit: number;
  page: number;
}

export interface ListProductQuery {
  listProduct: ListProductQueryData;
}

export type ListCustomerQueryVariables = {
  id?: StringFilterInput;
  email?: StringFilterInput;
  phone?: StringFilterInput;
  search?: string;
  pagination?: PaginationInput;
}

export type ListCustomerQueryData = {
  count: number;
  data: Array<{
  id: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  fullName?: string;
  addresses?: Array<{
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: {
  id?: string;
  name: string;
  code?: string;
};
  state?: {
  id?: string;
  name?: string;
  code?: string;
};
  country: {
  id?: string;
  name: string;
  code?: string;
  iso2?: string;
  iso3?: string;
};
  postalCode?: string;
}>;
}>;
  hasNext: boolean;
  limit: number;
  page: number;
}

export interface ListCustomerQuery {
  listCustomer: ListCustomerQueryData;
}

export type ListCampaignQueryVariables = {
  pagination?: PaginationInput;
  includeDeleted?: boolean;
}

export type ListCampaignQueryData = {
  count: number;
  data: Array<{
  id: string;
  title: string;
  type: CampaignTypeEnum;
  dateRange?: {
  start?: number;
  end?: number;
};
  tieredDiscount?: {
  rules: Array<{
  amount: number;
}>;
};
  translations?: Array<{
  locale: string;
  title?: string;
}>;
  isFreeShipping?: boolean;
  hasCoupon: boolean;
  deleted: boolean;
}>;
  hasNext: boolean;
  limit: number;
  page: number;
}

export interface ListCampaignQuery {
  listCampaign: ListCampaignQueryData;
}

export type CreateStorefrontJSScriptMutationVariables = {
  input: CreateStorefrontJSScriptInput;
}

export type CreateStorefrontJSScriptMutationData = {
  id: string;
  name: string;
  isActive: boolean;
  storefrontId: string;
}

export interface CreateStorefrontJSScriptMutation {
  createStorefrontJSScript: CreateStorefrontJSScriptMutationData;
}

export type UpdateStorefrontJSScriptMutationVariables = {
  input: UpdateStorefrontJSScriptInput;
}

export type UpdateStorefrontJSScriptMutationData = {
  id: string;
  name: string;
  isActive: boolean;
  storefrontId: string;
}

export interface UpdateStorefrontJSScriptMutation {
  updateStorefrontJSScript: UpdateStorefrontJSScriptMutationData;
}

export type DeleteStorefrontJSScriptMutationVariables = {}

export type DeleteStorefrontJSScriptMutationData = boolean

export interface DeleteStorefrontJSScriptMutation {
  deleteStorefrontJSScript: DeleteStorefrontJSScriptMutationData;
}

export class GeneratedQueries {
  client: BaseGraphQLAPIClient<any>;

  constructor(client: BaseGraphQLAPIClient<any>) {
    this.client = client;
  }

  async getMerchant(): Promise<APIResult<Partial<GetMerchantQuery>>> {
    const query = `
  query getMerchant {
    getMerchant {
      id
      email
      storeName
    }
  }
`;
    return this.client.query<Partial<GetMerchantQuery>>({ query });
  }

  async getAuthorizedApp(): Promise<APIResult<Partial<GetAuthorizedAppQuery>>> {
    const query = `
  query getAuthorizedApp {
    getAuthorizedApp {
      id
      salesChannelId
    }
  }
`;
    return this.client.query<Partial<GetAuthorizedAppQuery>>({ query });
  }

  async getSalesChannel(): Promise<APIResult<Partial<GetSalesChannelQuery>>> {
    const query = `
  query getSalesChannel {
    getSalesChannel {
      id
      name
      type
    }
  }
`;
    return this.client.query<Partial<GetSalesChannelQuery>>({ query });
  }

  async listStorefront(): Promise<APIResult<Partial<ListStorefrontQuery>>> {
    const query = `
  query listStorefront {
    listStorefront {
      id
      name
      type
      salesChannelId
      domains {
        name
      }
    }
  }
`;
    return this.client.query<Partial<ListStorefrontQuery>>({ query });
  }

  async listSalesChannel(): Promise<APIResult<Partial<ListSalesChannelQuery>>> {
    const query = `
  query listSalesChannel {
    listSalesChannel {
      id
      name
      type
    }
  }
`;
    return this.client.query<Partial<ListSalesChannelQuery>>({ query });
  }

  async listProductBrand(variables: ListProductBrandQueryVariables): Promise<APIResult<Partial<ListProductBrandQuery>>> {
    const query = `
  query listProductBrand($search: String) {
    listProductBrand(search: $search) {
      id
      name
      description
      metaData {
        slug
      }
    }
  }
`;
    return this.client.query<Partial<ListProductBrandQuery>>({ query, variables });
  }

  async listProduct(variables: ListProductQueryVariables): Promise<APIResult<Partial<ListProductQuery>>> {
    const query = `
  query listProduct($id: StringFilterInput, $search: String, $pagination: PaginationInput) {
    listProduct(id: $id, search: $search, pagination: $pagination) {
      count
      data {
        id
        name
        description
        shortDescription
        metaData {
          id
          slug
        }
        tags {
          id
          name
        }
        brand {
          id
          name
        }
        categories {
          id
          name
        }
        variants {
          id
          sku
          isActive
          images {
            imageId
            fileName
            isMain
            order
            isVideo
          }
          prices {
            sellPrice
            discountPrice
            buyPrice
            currencyCode
            currencySymbol
            priceListId
          }
          attributes {
            value
            productAttributeId
            productAttributeOptionId
            imageIds
          }
          stocks {
            stockCount
            stockLocationId
          }
        }
      }
      hasNext
      limit
      page
    }
  }
`;
    return this.client.query<Partial<ListProductQuery>>({ query, variables });
  }

  async listCustomer(variables: ListCustomerQueryVariables): Promise<APIResult<Partial<ListCustomerQuery>>> {
    const query = `
  query listCustomer($id: StringFilterInput, $email: StringFilterInput, $phone: StringFilterInput, $search: String, $pagination: PaginationInput) {
    listCustomer(id: $id, email: $email, phone: $phone, search: $search, pagination: $pagination) {
      count
      data {
        id
        firstName
        lastName
        email
        phone
        fullName
        addresses {
          id
          firstName
          lastName
          phone
          addressLine1
          addressLine2
          city {
            id
            name
            code
          }
          state {
            id
            name
            code
          }
          country {
            id
            name
            code
            iso2
            iso3
          }
          postalCode
        }
      }
      hasNext
      limit
      page
    }
  }
`;
    return this.client.query<Partial<ListCustomerQuery>>({ query, variables });
  }

  async listCampaign(variables: ListCampaignQueryVariables): Promise<APIResult<Partial<ListCampaignQuery>>> {
    const query = `
  query listCampaign($pagination: PaginationInput, $includeDeleted: Boolean) {
    listCampaign(pagination: $pagination, includeDeleted: $includeDeleted) {
      count
      data {
        id
        title
        type
        dateRange {
          start
          end
        }
        tieredDiscount {
          rules {
            amount
          }
        }
        translations {
          locale
          title
        }
        isFreeShipping
        hasCoupon
        deleted
      }
      hasNext
      limit
      page
    }
  }
`;
    return this.client.query<Partial<ListCampaignQuery>>({ query, variables });
  }
}

export class GeneratedMutations {
  client: BaseGraphQLAPIClient<any>;

  constructor(client: BaseGraphQLAPIClient<any>) {
    this.client = client;
  }

  async createStorefrontJSScript(variables: CreateStorefrontJSScriptMutationVariables): Promise<APIResult<Partial<CreateStorefrontJSScriptMutation>>> {
    const mutation = `
  mutation createStorefrontJSScript($input: CreateStorefrontJSScriptInput!) {
    createStorefrontJSScript(input: $input) {
      id
      name
      isActive
      storefrontId
    }
  }
`;
    return this.client.mutate<Partial<CreateStorefrontJSScriptMutation>>({ mutation, variables });
  }

  async updateStorefrontJSScript(variables: UpdateStorefrontJSScriptMutationVariables): Promise<APIResult<Partial<UpdateStorefrontJSScriptMutation>>> {
    const mutation = `
  mutation updateStorefrontJSScript($input: UpdateStorefrontJSScriptInput!) {
    updateStorefrontJSScript(input: $input) {
      id
      name
      isActive
      storefrontId
    }
  }
`;
    return this.client.mutate<Partial<UpdateStorefrontJSScriptMutation>>({ mutation, variables });
  }

  async deleteStorefrontJSScript(): Promise<APIResult<Partial<DeleteStorefrontJSScriptMutation>>> {
    const mutation = `
  mutation deleteStorefrontJSScript {
    deleteStorefrontJSScript
  }
`;
    return this.client.mutate<Partial<DeleteStorefrontJSScriptMutation>>({ mutation });
  }
}

export class ikasAdminGraphQLAPIClient<TokenData> extends BaseGraphQLAPIClient<TokenData> {
  queries: GeneratedQueries;
  mutations: GeneratedMutations;

  constructor(options: BaseGraphQLAPIClientOptions<TokenData>) {
    super(options);
    this.queries = new GeneratedQueries(this);
    this.mutations = new GeneratedMutations(this);
  }
}
