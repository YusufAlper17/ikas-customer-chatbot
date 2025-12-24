import { BaseGraphQLAPIClient, BaseGraphQLAPIClientOptions, APIResult } from '@ikas/admin-api-client';

export type OrderStatusEnum = string;
export type OrderPaymentStatusEnum = string;
export type OrderPackageStatusEnum = string;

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

export type ListOrderQueryVariables = {
  id?: StringFilterInput;
}

export type ListOrderQueryData = {
  data: Array<{
  id: string;
  orderNumber?: string;
  orderedAt?: number;
  status: OrderStatusEnum;
  orderPaymentStatus?: OrderPaymentStatusEnum;
  orderPackageStatus?: OrderPackageStatusEnum;
  totalFinalPrice: number;
  currencyCode: string;
  customer?: {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  fullName?: string;
};
  billingAddress?: {
  firstName: string;
  lastName: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: {
  name: string;
};
  state?: {
  name?: string;
};
  country: {
  name: string;
};
  postalCode?: string;
};
  shippingAddress?: {
  firstName: string;
  lastName: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: {
  name: string;
};
  state?: {
  name?: string;
};
  country: {
  name: string;
};
  postalCode?: string;
};
  orderLineItems: Array<{
  id: string;
  quantity: number;
  finalPrice?: number;
  variant: {
  id?: string;
  name: string;
  sku?: string;
};
}>;
}>;
}

export interface ListOrderQuery {
  listOrder: ListOrderQueryData;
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

  async listOrder(variables: ListOrderQueryVariables): Promise<APIResult<Partial<ListOrderQuery>>> {
    const query = `
  query listOrder($id: StringFilterInput) {
    listOrder(id: $id) {
      data {
        id
        orderNumber
        orderedAt
        status
        orderPaymentStatus
        orderPackageStatus
        totalFinalPrice
        currencyCode
        customer {
          id
          firstName
          lastName
          email
          phone
          fullName
        }
        billingAddress {
          firstName
          lastName
          phone
          addressLine1
          addressLine2
          city {
            name
          }
          state {
            name
          }
          country {
            name
          }
          postalCode
        }
        shippingAddress {
          firstName
          lastName
          phone
          addressLine1
          addressLine2
          city {
            name
          }
          state {
            name
          }
          country {
            name
          }
          postalCode
        }
        orderLineItems {
          id
          quantity
          finalPrice
          variant {
            id
            name
            sku
          }
        }
      }
    }
  }
`;
    return this.client.query<Partial<ListOrderQuery>>({ query, variables });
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
}

export class ikasAdminGraphQLAPIClient<TokenData> extends BaseGraphQLAPIClient<TokenData> {
  queries: GeneratedQueries;

  constructor(options: BaseGraphQLAPIClientOptions<TokenData>) {
    super(options);
    this.queries = new GeneratedQueries(this);
  }
}
