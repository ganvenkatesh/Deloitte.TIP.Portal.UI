'use strict';

/**
 * @class portalConfigProvider
 * @description Service for handling Portal CONFIG constant
 * @member tip.portal
 * @namespace tip.portal.config
 */

angular.module('tip.portal.config', [])
    .constant('ccId', 'f2d13e71-2451-4071-bfd9-18c100724bcd')
    .constant('aaId', '98e052a4-b764-4229-8d5c-d0e9f08e4fb3')
    .constant('CONFIG', {})
    .provider('portalConfig', ['CONFIG', function (CONFIG) {
        var _CONFIG_ = {
            MODULES: {
                'c9a71a7e-d8c0-e3bf-9da4-d121fc22d799': {
                    type: 'MODULE_DOMAIN',
                    id: 'c9a71a7e-d8c0-e3bf-9da4-d121fc22d799',
                    title: 'Portal',
                    name: "portal",
                    sref: 'tip.home'
                }
            },
            COMMON_ERROR_HANDLING: {
                CONTACT_US_STATE: 'tip.support.contact-us',
                ERROR_PAGE_STATE: 'tip.error'
            },
            MODULE_CONFIGS: {},
            SET_OF_URLS: window ? window.__ENV : {},
            ANA_AUTHORIZATION_CONFIG: {
                POST_LOGOUT_REDIRECT_URI: undefined,
                CLIENT_ID: undefined,
                SET_TOKEN_URL: undefined,
                CLIENT_UI_BASE_DIR: 'bower_components/Deloitte.TIP.AA.Client.UI/'
            },
            APP_FOLDER: '',
            CUSTOM_FOOTER_ELEMENT: undefined
        };
        var CURRENT_MODULE_ID = undefined;
        var CURRENT_MODULE_ADMIN_STATE = undefined;
        var ADMIN_SCREENS_STATE = undefined;
        var LOCAL_ENDPOINT_CONFIG = undefined;
        var WEBAPI_AJAX_CACHING_POLICY = false;
        var ADMIN_WRENCH_CONFIG = undefined;
        var MODULE_HOME_STATE = undefined;
        var POSTLOGOUT_FUNCTION = undefined;

        angular.copy(_CONFIG_, CONFIG);

        /**
         * @function registerModule
         * @description registers navigation module and extends Portal CONFIG.MODULES object
         * @member portalConfigProvider
         * @param {String} moduleName - name and key of module in CONFIG.MODULES object map
         * @param {Object} module - JSON object of navigation module
         */


        this.registerModule = function (moduleName, module) {
            CONFIG.MODULES[moduleName] = module;
            MODULE_HOME_STATE = angular.isDefined(module.homeState) ? module.homeState : 'tip.home';
        };

        /**
         * @function setCurrentModuleID
         * @description Set current module ID
         * @member portalConfigProvider
         * @param {String} moduleID - Module ID
         */


        this.setCurrentModuleID = function (moduleID) {
            CURRENT_MODULE_ID = moduleID.toLowerCase();

        };
        /**
         * @function getCurrentModuleID
         * @description Get current module ID
         * @member portalConfigProvider
         * @return {String} moduleID - Module ID
         */


        this.getCurrentModuleID = function () {
            return CURRENT_MODULE_ID;
        };


        /**
         * @function registerModuleConfig
         * @description registers module config for lazy loading of module sources
         * @member portalConfigProvider
         * @param {String} moduleID - module ID
         * @param {Object} moduleConfig - module config object for lazy loading
         */

        this.registerModuleConfig = function (moduleID, moduleConfig) {
            CONFIG.MODULE_CONFIGS[moduleID] = moduleConfig;
            CURRENT_MODULE_ID = moduleID;
            ADMIN_SCREENS_STATE = CURRENT_MODULE_ADMIN_STATE = moduleConfig.rootState + '.admin';
        };

        /**
         * @function getCurrentModuleRootState
         * @description gets module ui-router root state
         * @member portalConfigProvider
         * @return moduleRootState
         */

        this.getCurrentModuleRootState = function () {
            return angular.isDefined(CONFIG.MODULE_CONFIGS[this.getCurrentModuleID()]) &&
            angular.isDefined(CONFIG.MODULE_CONFIGS[this.getCurrentModuleID()].rootState) ?
                CONFIG.MODULE_CONFIGS[this.getCurrentModuleID()].rootState : 'tip';
        };

        /**
         * @function getCurrentModuleAdminState
         * @description gets module ui-router ADMIN state
         * @member portalConfigProvider
         * @return moduleAdminState
         */

        this.getCurrentModuleAdminState = function () {
            return angular.isDefined(CURRENT_MODULE_ADMIN_STATE) ? CURRENT_MODULE_ADMIN_STATE : 'tip.admin';
        };

        /**
         * @function getCurrentModuleHState
         * @description gets module ui-router HOME state
         * @member portalConfigProvider
         * @return moduleHomeState
         */

        this.getCurrentModuleHomeState = function () {
            return angular.isDefined(CONFIG.MODULE_CONFIGS[CURRENT_MODULE_ID]) ? CONFIG.MODULE_CONFIGS[CURRENT_MODULE_ID].homeState : 'tip.home';
        };

        /**
         * @function setCustomFooterData
         * @description sets Custom footer
         * @member portalConfigProvider
         * @param {String} HTMLelement - pass directive of new footer i.e. <custom-footer></custom-footer>
         */
        this.setCustomFooterDirective = function (HTMLelement) {
            CONFIG.CUSTOM_FOOTER_ELEMENT = HTMLelement;
        };

        /**
         * @function setCustomContactUsState
         * @description sets state for custom contact us form
         * @member portalConfigProvider
         * @param {String} customState - custom state for contact us form
         */

        this.setCustomContactUsState = function (customState) {
            CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE = customState;
        };

        /**
         * @function setAAClientUIBaseDir
         * @description sets A&A Client UI Base Dir
         * @member portalConfigProvider
         * @param {String} clientBaseDir - A&A Client UI Base Dir
         */

        this.setAAClientUIBaseDir = function (clientBaseDir) {
            CONFIG.ANA_AUTHORIZATION_CONFIG.CLIENT_UI_BASE_DIR = clientBaseDir;
        };

        /**
         * @function setCustomAppFolder
         * @description sets Custom app folder
         * @member portalConfigProvider
         * @param {String} appFolder - App folder string
         */

        this.setCustomAppFolder = function (appFolder) {
            CONFIG.APP_FOLDER = appFolder;
        };

        /**
         * @function setClientID
         * @description sets clients id which will be used for authentication with A&A
         * @member portalConfigProvider
         * @param {String} clientID - Clients ID
         */

        this.setClientID = function (clientID) {
            CONFIG.ANA_AUTHORIZATION_CONFIG.CLIENT_ID = clientID;
        };

        /**
         * @function setTokenUrl
         * @description sets clients id which will be used for authentication with A&A
         * @member portalConfigProvider
         * @param {String} tokenUrl - token url
         */

        this.setTokenUrl = function (tokenUrl) {
            CONFIG.ANA_AUTHORIZATION_CONFIG.SET_TOKEN_URL = tokenUrl;
        };

        /**
         * @function setCusutomAdminScreensState
         * @description sets admin screens state
         * @member portalConfigProvider
         * @param {String} state - Admin screens state
         */

        this.setCusutomAdminScreensState = function (state) {
            ADMIN_SCREENS_STATE = state;
        };

        /**
         * @function setPostLogoutRedirectUri
         * @description sets post logout redirect uri which will be used for redirect user after logout
         * @member portalConfigProvider
         * @param {String} postLogoutRedirectUri - post logout redirect uri
         */

        this.setPostLogoutRedirectUri = function (postLogoutRedirectUri) {
            CONFIG.ANA_AUTHORIZATION_CONFIG.POST_LOGOUT_REDIRECT_URI = postLogoutRedirectUri;
        };

        /**
         * @function setLocalEndpointConfig
         * @description sets local endpoint config path to JSON file
         * @member portalConfigProvider
         * @param {String} localEndpointConfig - path to local endpoint config JSON file
         */

        this.setLocalEndpointConfig = function (localEndpointConfig) {
            LOCAL_ENDPOINT_CONFIG = localEndpointConfig;
        };

        /**
         * @function setWebAPIAjaxCachingPolicy
         * @description sets WebAPI and Ajax caching policy
         * @member portalConfigProvider
         * @param {boolean} cachingPolicy - caching policy true or false
         */

        this.setWebAPIAjaxCachingPolicy = function (cachingPolicy) {
            WEBAPI_AJAX_CACHING_POLICY = cachingPolicy;
        };
        /**
         * @function getWebAPIAjaxCachingPolicy
         * @description get WebAPI and Ajax caching policy
         * @member portalConfigProvider
         * @return {boolean} cachingPolicy - caching policy true or false
         */

        this.getWebAPIAjaxCachingPolicy = function () {
            return WEBAPI_AJAX_CACHING_POLICY;
        };

        /**
         * @function setAdminWrenchConfig
         * @description sets admin screens wrench config for visibility
         * @member portalConfigProvider
         * @param {Object} config -  boolean flag or permissions object
         */

        this.setAdminWrenchConfig = function (config) {
            ADMIN_WRENCH_CONFIG = config;
        };

        /**
         * @function getAdminWrenchConfig
         * @description gets admin screens wrench config
         * @member portalConfigProvider
         * @return {Object} config -  boolean flag or permissions object
         */

        this.getAdminWrenchConfig = function () {
            return ADMIN_WRENCH_CONFIG;
        };

        /**
         * @function getModuleHomeState
         * @description gets module home state to which redirect after login
         * @member portalConfigProvider
         * @return {String} state -  module home state
         */

        this.getModuleHomeState = function () {
            return MODULE_HOME_STATE;
        };

        this.$get = [
            'CONFIG',
            function (CONFIG) {
                return {
                    registerModule: function (moduleName, module) {
                        if (angular.isUndefined(CONFIG.MODULES[moduleName])) {
                            CONFIG.MODULES[moduleName] = module;
                        } else {
                            //console.log('Module: '+ moduleName + ' already defined');
                        }
                    },

                    getCurrentModuleID: function () {
                        return CURRENT_MODULE_ID;
                    },

                    getCurrentModuleHomeState: function () {
                        return angular.isDefined(CONFIG.MODULE_CONFIGS[CURRENT_MODULE_ID]) ? CONFIG.MODULE_CONFIGS[CURRENT_MODULE_ID].homeState : 'tip.home';
                    },

                    getCurrentModuleAdminState: function () {
                        return angular.isDefined(CURRENT_MODULE_ADMIN_STATE) ? CURRENT_MODULE_ADMIN_STATE : 'tip.admin';
                    },

                    getLocalEndpointConfig: function () {
                        return LOCAL_ENDPOINT_CONFIG;
                    },
                    getWebAPIAjaxCachingPolicy: function () {
                        return WEBAPI_AJAX_CACHING_POLICY;
                    },

                    getAdminWrenchConfig: function () {
                        return ADMIN_WRENCH_CONFIG;
                    },
                    getModuleHomeState: function () {
                        return MODULE_HOME_STATE;
                    },

                    getPostLogoutFunction: function() {
                        return POSTLOGOUT_FUNCTION;
                    },

                    setPostLogoutFunction: function(func) {
                    POSTLOGOUT_FUNCTION = func;
                    }
                }
            }
        ];

    }]);
