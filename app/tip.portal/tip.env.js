/*
* This file ment to be overwritten after deployment build with specific values for current ENV
* It is also used for local development. In local development case you must set these values manually.
* Portal will use these values to identify current endpoint url for AA and will authorize module endpoints
* */
(function (window) {
    window.__ENV = window.__ENV || {};

    if (location.hostname === 'localhost') {
        window.__ENV.TIPCORE_ENDPOINT = 'https://coreapi.us.int.taxplatform.deloitte.com/';
        window.__ENV.IDENTITY_PROVIDER_URL = 'https://idsrv.us.int.taxplatform.deloitte.com';
        window.__ENV.ANA_ENDPOINT = 'https://aaapi.us.int.taxplatform.deloitte.com/aa';
        if (!window.tip) window.tip = {};
        window.tip.environment = '#{FE_CONFIG}';
    } else {
        window.__ENV.TIPCORE_ENDPOINT = 'https://#{TIPCORE_ENDPOINT}#/';
        window.__ENV.IDENTITY_PROVIDER_URL = 'https://#{IDENTITY_PROVIDER_URL}#';
        window.__ENV.ANA_ENDPOINT = 'https://#{ANA_ENDPOINT}#/aa';
        if (!window.tip) window.tip = {};
        window.tip.environment = '#{FE_CONFIG}';
    }
}(this));
