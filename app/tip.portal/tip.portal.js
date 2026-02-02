(function () {
    'use strict';

    angular
        .module('tip.portal', [
            'ui.bootstrap',
            'rt.eventemitter',
            'oc.lazyLoad',
            'tip.aa.oidc',
            'tip.aa.oidc.loader',
            // Modules required for TipUI
            'ngAnimate',
            'ngSanitize',
            // 'kendo.directives',
            'nsPopover',
            'ui.router',
            'tipui.core',
            'tip.portal.security',
            'tip.portal.config',
            'tip.portal.modules',
            'tip.portal.modalstate',
            'tip.portal.components',
            'tip.portal.user',
            'tip.portal.info'
        ])
        .config(appConfig)
        .run(runConfig);

    runConfig.$inject = [
        '$rootScope',
        'tip.aa.oidc.authService',
        'portalConfigManager',
        '$interval',
        'CONFIG',
        '$state',
        '$q',
        'portalNavigation',
        '$location',
        'User',
        'portalModulesManager',
        'portalFooter',
        'tip.portal.components.aa.config-service',
        'tipInterceptors',
        'portalConfig'
    ];

    function runConfig(
        $rootScope,
        authService,
        portalConfigManager,
        $interval,
        CONFIG,
        $state,
        $q,
        portalNavigation,
        $location,
        User,
        portalModulesManager,
        portalFooter,
        tipAaComponentsConfig,
        tipInterceptors,
        portalConfig) {

        var configLoaded = false;
        var interval = null;
        var states = [];

        authEndpoints(CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'uiservices/api/tip/v1/ui/modules/configuration');
        $rootScope.$on('$stateChangeStart', function (event, toState, toParams, fromState, fromParams) {
            portalConfig.getCurrentModuleID();

            states.push(toState);
            if (configLoaded === true) {
                return;
            }
            if (angular.isDefined(interval)) {
                $interval.cancel(interval);
            }
            event.preventDefault();

            interval = $interval(function () {

                if (configLoaded === true) {
                    states = states.filter(function (state) {
                        return state.name !== "set-token";
                    });
                    $interval.cancel(interval);
                    portalNavigation.setCurrentState(states[0]);
                    portalNavigation.init();

                    var moduleHomeState = portalConfig && portalConfig.getCurrentModuleHomeState();
                    if (toState.url === '/' && toState.name !== moduleHomeState) {
                        $state.go(moduleHomeState, toParams);
                    } else {
                        $state.go(states[0], toParams);
                    }
                }
            });

        });
        $rootScope.$on('$stateChangeSuccess', function (event, toState, toParams, fromState, fromParams) {
            portalNavigation.setCurrentState(toState);
            portalNavigation.init();

            if (portalNavigation.getCurrentModule()) {
                if (toState.name !== CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE && angular.isUndefined(_.find(portalNavigation.getUserModules(), function (module) {
                    return module.id === portalConfig.getCurrentModuleID();
                }))) {
                    $state.go(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE, {status: 403});
                } else {
                    $rootScope.$broadcast('tipui.nav-top.selected', portalNavigation.getSelectedTopMenu());
                    $rootScope.$broadcast('tipui.nav-module.selected', portalNavigation.getCurrentModule());
                }

            }
        });

        function authEndpoints(endpoints) {
            /*
            *   only include port in redirect url if local dev environment
            */
            var redirectUrl = $location.protocol() + '://' + $location.host();

            if ($location.host().toLowerCase() === 'localhost') {
                redirectUrl += ':' + $location.port();
            }

            if (CONFIG.APP_FOLDER) {
                redirectUrl += '/' + CONFIG.APP_FOLDER;
            }

            authService.init({
                setTokenUrl: CONFIG.ANA_AUTHORIZATION_CONFIG.SET_TOKEN_URL,
                apiEndPoint: [].concat(endpoints),
                store: window.sessionStorage,
                clientId: CONFIG.ANA_AUTHORIZATION_CONFIG.CLIENT_ID || 'tipportal',
                redirectUri: redirectUrl + '/set-token/',
                postLogoutRedirectUri: CONFIG.ANA_AUTHORIZATION_CONFIG.POST_LOGOUT_REDIRECT_URI,
                responseType: 'id_token token',
                scope: 'openid tipid taxtip',
                authority: CONFIG.SET_OF_URLS.IDENTITY_PROVIDER_URL + '/idsrv',
                redirectUrlStateAfterSetToken: portalConfig.getModuleHomeState(),
                dir: CONFIG.ANA_AUTHORIZATION_CONFIG.CLIENT_UI_BASE_DIR
                //}, {moduleId: '98e052a4-b764-4229-8d5c-d0e9f08e4fb3'});
            }, { moduleId: '' }).then(function(user) {
                if(user){
                    if (configLoaded === false) {
                        portalConfigManager.getEndpoints().then(function (endpoints) {
                            authService.apiEndPoint = [].concat(endpoints);
                        }).then(function () {

                            tipAaComponentsConfig.init({
                                endPoints: {
                                    endPointAa: CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/',
                                    endPointCc: CONFIG.SET_OF_URLS.CC_ENDPOINT,
                                    endPointTipCore: CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT
                                }
                            });
                            $q.all([
                                // Here we load all configs with portalConfigManager.
                                portalNavigation.loadUserModules(),
                                portalConfigManager.getUser(),
                                User.getProfile()
                            ]).then(function (response) {
                                //When all configs are loaded flag `configLoaded` are set to true and ui-router resolves application loading.
                                //Now all all config data can be reached in application without doing additional calls to endpoints
                                //As we already loaded logged in user data we can get it like that: portalConfigManager.user.data
                                //$rootScope.$emit("portalConfigManager:loaded");

                                portalModulesManager.loadModuleConfigs().then(function () {
                                    portalFooter.initTOU();
                                }).then(function () {
                                    portalModulesManager.loadAuthorizedModules().then(function (response) {
                                        configLoaded = true;
                                        //Default module is first module defined in CONFIG.MODULES

                                    }, function (error) {

                                        configLoaded = true;
                                    })
                                });

                            });
                        });
                    }
                    if (portalConfig.getWebAPIAjaxCachingPolicy()) {
                        // prevent caching for AJAX requests by adding timestamp
                        // for $http
                        tipInterceptors.setRequestFunction(function (request) {
                            if (!_.endsWith(request.url, '.html')) {
                                // we shouldn't prevent caching for templates,
                                // alse, local server via `grunt serve` can't ignore additional GET-args for static files
                                _.extend(request, {params: {_: (new Date()).getTime()}});
                            }
                            return request;
                        });
                        // for jQuery, which are used by Kendo DataSources
                        $.ajaxSetup({
                            beforeSend: function (xhr, options) {
                                var s = '_=' + (new Date()).getTime();
                                if (options.url.indexOf('?') > -1) {
                                    s = '&' + s;
                                } else {
                                    s = '?' + s;
                                }
                                options.url += s;
                            }
                        });
                    }
                }
            });
        }

    }

    appConfig.$inject = ['$httpProvider', 'tipPortalContextBarProvider', 'CONFIG'];

    function appConfig($httpProvider, tipPortalContextBarProvider, CONFIG) {


        //$qProvider.errorOnUnhandledRejections(false);
        $httpProvider.interceptors.push('tipInterceptors');
    }
})();
