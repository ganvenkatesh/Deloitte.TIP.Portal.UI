'use strict';

(function () {
    var configLoaded = false;
    var modulesLoaded = false;
    var initialState;
    var portalModules = [];
    var unauthorizedModules = [];
    var _stateProvider;
    var _ocLazyLoadProvider;

    angular.module('tip.portal.modules', ['oc.lazyLoad'])
        .config(['$ocLazyLoadProvider', '$stateProvider', '$urlRouterProvider', 'CONFIG', 'portalConfigProvider', function ($ocLazyLoadProvider, $stateProvider, $urlRouterProvider, CONFIG, portalConfigProvider) {
            _stateProvider = $stateProvider;
            _ocLazyLoadProvider = $ocLazyLoadProvider;

            $ocLazyLoadProvider.config({
                debug: false,
                events: false
            });

            $urlRouterProvider.otherwise(function ($injector, $location) {
                var $state = $injector.get('$state');
                var $stateParams = $injector.get('$stateParams');
                $state.go('tip.loading', $stateParams, {location: false});

                // save initial state before configuration has loaded
                if (!configLoaded) {
                    initialState = $location.path();
                }
                // modules have loaded then go to 404 or 403
                if (modulesLoaded) {
                    var path = $location.path();

                    // extract initial part of url,
                    var mod = path.split('/')[1];
                    if (mod) {
                        mod = mod.toLowerCase();
                    }

                    // check to see if url is pointing to a module,
                    // if so then redirect them to module's home
                    var matchFound = false;
                    for (var i  in CONFIG.MODULE_CONFIGS) {
                        if (CONFIG.MODULE_CONFIGS[i].urlName && CONFIG.MODULE_CONFIGS[i].urlName.toLowerCase() === mod.toLowerCase()) {
                            $state.go(CONFIG.MODULE_CONFIGS[i].homeState);
                            matchFound = true;
                        }
                    }

                    if (!matchFound) {
                        // if module exists but is not authorized to access then show 403
                        if (unauthorizedModules.indexOf(mod) >= 0) {
                            $stateParams.status = 403;
                        }
                        // invalid url show a 404 error
                        else {
                            $stateParams.status = 404;
                        }

                        // show error message if common error handling is turned on
                        if (angular.isDefined(CONFIG.COMMON_ERROR_HANDLING) && angular.isDefined(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE)) {
                            $state.go(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE, $stateParams, {location: false});
                        }
                        // default to portal home
                        else {
                            $state.go(portalConfigProvider.getCurrentModuleHomeState());
                        }
                    }
                }
            });
        }])
        .run([

            'portalModulesManager',
            function (
                portalModulesManager
            ) {

            }])
        .service('portalModulesManager', [
            '$state',
            '$q',
            '$ocLazyLoad',
            '$urlRouter',
            '$rootScope',
            '$http',
            'portalConfigManager',
            '$location',
            'portalNavigation',
            '$timeout',
            'CONFIG',
            '$window',
            'portalConfig',
            function (
                $state,
                $q,
                $ocLazyLoad,
                $urlRouter,
                $rootScope,
                $http,
                portalConfigManager,
                $location,
                portalNavigation,
                $timeout,
                CONFIG,
                $window,
                portalConfig) {

                var service = {};

                service.loadModuleConfigs = function () {
                    /*
                     *   load all module configs
                     *   first checks to see if the file is present
                     */
                    var moduleConfigsToLoad = [];
                    angular.forEach(CONFIG.MODULE_CONFIGS, function (moduleConfig) {
                        moduleConfigsToLoad.push(moduleConfig.baseUrl + moduleConfig.config + '?q=' + new Date().getTime());
                        var stateName = moduleConfig.rootState;
                        var state = {
                            name: moduleConfig.rootState,
                            url: moduleConfig.urlName && moduleConfig.urlName !== '' ? '/' + moduleConfig.urlName : '',
                            abstract: true,
                            template: '<ui-view></ui-view>',
                            parent: 'tip'
                        };
                        _stateProvider.state(stateName, state);
                    });

                    return $ocLazyLoad.load(moduleConfigsToLoad);
                };

                service.loadAuthorizedModules = function () {
                    portalModules = CONFIG.MODULES;


                    $rootScope.$emit('portalModuleManager:loaded');
                    $rootScope.$broadcast('tipui.nav-module.update');


                    if (portalModules.length === 0) {
                        return $state.go('tip.no-modules');
                    } else {
                        // register parent module routes with lazy loading
                        var req = [];
                        angular.forEach(portalModules, function (module) {
                            if (module.id.toLowerCase() === portalConfig.getCurrentModuleID() && angular.isDefined(CONFIG.MODULE_CONFIGS[module.id.toLowerCase()])) {
                                module.baseUrl = CONFIG.MODULE_CONFIGS[module.id.toLowerCase()].baseUrl;
                                req.push(module.baseUrl + module.routes + '?q=' + new Date().getTime());
                                angular.forEach(module.files, function (file) {
                                    req.push(module.baseUrl + file);
                                });
                            }
                        });

                        // load all module routes
                        return $ocLazyLoad.load({serie: true, files: req}).finally(function () {
                            modulesLoaded = true;
                            $timeout(function () {
                                $location.url(initialState);
                            }, 100);
                        });
                    }
                };

                return service;
            }]);
}());
