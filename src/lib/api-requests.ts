import axios from 'axios';
import { GetMerchantApiResponse } from '../app/api/ikas/get-merchant/route';
import { InstallationStatusResponse } from '../app/api/ikas/installation-status/route';
import { ApiResponseType } from '../globals/constants';

export async function makePostRequest<T>({ url, data, token }: { url: string; data?: unknown; token?: string }) {
  return axios.post<ApiResponseType<T>>(url, data, {
    headers: token
      ? {
          Authorization: `JWT ${token}`,
        }
      : undefined,
  });
}

export async function makeGetRequest<T>({ url, data, token }: { url: string; data?: unknown; token?: string }) {
  return axios.get<ApiResponseType<T>>(url, {
    params: data,
    headers: token
      ? {
          Authorization: `JWT ${token}`,
        }
      : undefined,
  });
}

export const ApiRequests = {
  ikas: {
    getMerchant: (token: string) => makeGetRequest<GetMerchantApiResponse>({ url: '/api/ikas/get-merchant', token }),
    getInstallationStatus: (token: string) =>
      makeGetRequest<InstallationStatusResponse>({ url: '/api/ikas/installation-status', token }),
    completeOnboarding: (token: string) =>
      makePostRequest<{ success: boolean }>({ url: '/api/ikas/complete-onboarding', token }),
    reinstallWidget: (token: string) =>
      makePostRequest<{ success: boolean; storefrontScriptId?: string }>({ url: '/api/ikas/reinstall-widget', token }),
  },
};
