import { getApiUrl, appUri, stagingWsUri } from './environment.production';

export const environment = {
  production: false,
  appUri: appUri,
  apiUrl: getApiUrl(),
  wsUrl: stagingWsUri,
  cloudName: 'w28vsff3',
  presetName: 'pindder',
  stripe_pk: 'pk_test_51SDPx7JpXUibtX37NsVSpg4ZEiHjRyku980u6vBEVdHiZhb1ZHyTvRT1KenCKL8vzUIjUzFV2d9knp0TOVW2jOvj000YHK3c94'
};
