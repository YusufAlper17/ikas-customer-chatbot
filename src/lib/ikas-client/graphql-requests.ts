import { gql } from 'graphql-request';

export const GET_MERCHANT = gql`
  query getMerchant {
    getMerchant {
      id
      email
      storeName
    }
  }
`;

export const GET_AUTHORIZED_APP = gql`
  query getAuthorizedApp {
    getAuthorizedApp {
      id
      salesChannelId
    }
  }
`;

export const GET_SALES_CHANNEL = gql`
  query getSalesChannel {
    getSalesChannel {
      id
      name
      type
    }
  }
`;

export const LIST_STOREFRONT = gql`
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

export const LIST_SALES_CHANNEL = gql`
  query listSalesChannel {
    listSalesChannel {
      id
      name
      type
    }
  }
`;

export const LIST_PRODUCT_BRAND = gql`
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

export const LIST_PRODUCT = gql`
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

export const LIST_CUSTOMER = gql`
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

export const LIST_CAMPAIGN = gql`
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

export const CREATE_STOREFRONT_JS_SCRIPT = gql`
  mutation createStorefrontJSScript($input: CreateStorefrontJSScriptInput!) {
    createStorefrontJSScript(input: $input) {
      id
      name
      isActive
      storefrontId
    }
  }
`;

export const UPDATE_STOREFRONT_JS_SCRIPT = gql`
  mutation updateStorefrontJSScript($input: UpdateStorefrontJSScriptInput!) {
    updateStorefrontJSScript(input: $input) {
      id
      name
      isActive
      storefrontId
    }
  }
`;

export const DELETE_STOREFRONT_JS_SCRIPT = gql`
  mutation deleteStorefrontJSScript {
    deleteStorefrontJSScript
  }
`;
