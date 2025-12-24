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

export const LIST_ORDER = gql`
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
  query listCampaign($pagination: PaginationInput, $dateRangeIsActive: CampaignDateRangeIsActiveFilterInput, $includeDeleted: Boolean) {
    listCampaign(pagination: $pagination, dateRangeIsActive: $dateRangeIsActive, includeDeleted: $includeDeleted) {
      count
      data {
        id
        title
        type
        dateRange {
          startDate
          endDate
        }
        fixedDiscount {
          discountType
          discountValue
        }
        tieredDiscount {
          rules {
            amount
          }
        }
        filter {
          type
          idList
        }
        translations {
          locale
          title
          description
        }
        isFreeShipping
        canCombineWithOtherCampaigns
        hasCoupon
        includeDiscountedProducts
        createdAt
        updatedAt
        deleted
      }
      hasNext
      limit
      page
    }
  }
`;
