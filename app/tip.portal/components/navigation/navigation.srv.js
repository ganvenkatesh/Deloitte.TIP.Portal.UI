'use strict';

angular
    .module('tip.portal.components.navigation')
    .service('portalNavigation', ['CONFIG', 'portalConfigManager', 'tipMessageBus', '$rootScope', '$http', 'portalConfig', 'tipSecurity', '$q', function (CONFIG, portalConfigManager, tipMessageBus, $rootScope, $http, portalConfig, tipSecurity, $q) {

        var service = {};
        service.currentState = undefined;
        service.userModules = [];
        service.currentModule = undefined;
        service.selectedTopMenu = undefined;
        service.currentLeftMenu = undefined;

        var tempModule, tempTopMenu;

        service.init = function () {
            $rootScope.navigationInitialized = false;
            service.initByState(CONFIG.MODULES, service.getCurrentState());
            //service.getUserModules();
        };

        service.getCurrentState = function () {
            return service.currentState;
        };

        service.setCurrentState = function (state) {
            service.currentState = state;
        };

        service.initByState = function (obj, state) {
            if (angular.isDefined(state)) {
                for (var key in obj) {

                    if (typeof obj[key] === 'object') {
                        service.initByState(obj[key], state);
                    }

                    if ($rootScope.navigationInitialized === true) {
                        return;
                    }

                    if (key === 'type') {
                        if (obj[key] === 'MODULE') {
                            tempModule = obj;
                            tempTopMenu = undefined;
                        } else if (obj[key] === 'TOP_MENU') {
                            tempTopMenu = obj;
                        }
                    }

                    if (angular.isDefined(tempModule) && angular.isDefined(tempTopMenu) && (obj[key] === state.name || CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE === state.name)) {
                        service.setCurrentModule(tempModule);
                        service.selectTopMenu(tempTopMenu);
                        $rootScope.navigationInitialized = true;
                        return;
                    } else if (angular.isDefined(tempModule) && (obj[key] === state.name || CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE === state.name)) {
                        service.setCurrentModule(tempModule);
                        service.selectTopMenu(tempModule.menu[Object.keys(tempModule.menu)[0]]);
                        $rootScope.navigationInitialized = true;
                        return;
                    } else if (key === 'quickLinks') {
                        return;
                    }
                }
            }
        };
        // modules list only for module selector
        service.loadUserModules = function () {

            var modulesDeferred = $q.defer();

            return $q.when($http.get(CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/self/modules'))
                .then(function (res) {
                    var _currentModule = {
                        id: portalConfig.getCurrentModuleID()
                    };
                    res.data.forEach(function (module) {
                        if (module.id.toLowerCase() === _currentModule.id) {
                            _currentModule.title = module.longName || module.name;
                            _currentModule.name = module.name;
                            _currentModule.type = 'MODULE';
                            _currentModule.sref = module.url;
                            _currentModule.config = module;


                            service.userModules.push(_currentModule);
                            service.setCurrentModule(_currentModule);
                            // Should find a better way to merge config object
                            if (_currentModule.id === module.id && CONFIG.MODULES[_currentModule.id]) {
                                CONFIG.MODULES[_currentModule.id].config.termsOfUse = module.termsOfUse;
                            }

                        } else if (module.url && (module.longName || module.name)) {
                            var m = {
                                type: 'MODULE_DOMAIN',
                                title: module.longName || module.name,
                                name: module.name,
                                sref: module.url,
                                id: module.id
                            };

                            service.userModules.push(m);
                        }
                    });

                    //Sort modules by title
                    service.userModules.sort(function (a, b) {
                        if (a.hasOwnProperty('isDefault') && a.isDefault) {
                            return -1;
                        }
                        else if (b.hasOwnProperty('isDefault') && b.isDefault) {
                            return 1;
                        }
                        else {
                            return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
                        }
                    });
                    modulesDeferred.resolve(service.userModules);
                    return modulesDeferred.promise;
                });

        };

        service.getUserModules = function () {
            return service.userModules;
        };

        service.setCurrentModule = function (module) {
            service.currentModule = module;
        };

        service.getCurrentModule = function () {
            return service.currentModule;
        };

        service.getCurrentTopMenuItems = function () {
            if (service.getCurrentModule() && angular.isDefined(service.getCurrentModule())) {
                return service.getCurrentModule().menu;
            }
            else {
                return {};
            }
        };

        service.selectTopMenu = function (selectedTopItem) {
            service.selectedTopMenu = selectedTopItem;

        };

        service.getSelectedTopMenu = function () {
            return service.selectedTopMenu;
        };

        service.getCurrentLeftMenuItems = function () {
            return angular.isDefined(service.getSelectedTopMenu()) && angular.isDefined(service.getSelectedTopMenu().leftMenu) ? service.getSelectedTopMenu().leftMenu : {};
        };

        service.getSelectedSection = function (item) {
            var selectedSection = {};

            if (Object.keys(service.getCurrentLeftMenuItems()).length !== 0) {
                service.getCurrentLeftMenuItems().forEach(function (element) {
                    if (angular.isDefined(element.elements)) {
                        element.elements.forEach(function (element1) {
                            if (angular.isDefined(item)) {
                                if (angular.isDefined(item.sref) && item.sref === element1.sref) {
                                    selectedSection.title = element.sectionTitle ? element.sectionTitle : element.title;
                                    selectedSection.showTooltip = angular.isDefined(element.showTooltip) ? element.showTooltip : false;
                                }
                            } else {
                                if (service.getCurrentState().name === element1.sref) {
                                    selectedSection.title = element.sectionTitle ? element.sectionTitle : element.title;
                                    selectedSection.showTooltip = angular.isDefined(element.showTooltip) ? element.showTooltip : false;
                                }
                            }
                        });
                    }
                });
            }
            /*{

             for (var key2 in currentLeftMenu[key1]) {
             if (service.getCurrentState() === currentLeftMenu[key1][key2].sref) {
             selectedSection.title = currentLeftMenu[key1].sectionTitle ? currentLeftMenu[key1].sectionTitle : currentLeftMenu[key1].title;
             selectedSection.showTooltip = angular.isDefined(currentLeftMenu[key1].showTooltip) ? currentLeftMenu[key1].showTooltip : false;
             }
             }
             }*/

            return selectedSection;
        };

        service.getLeftMenuItemBySref = function (currentModule, sref) {
            var leftMenu = currentModule.leftMenu.filter(function (menu1) {
                return (menu1.elements.filter(function (menu2) {
                    return menu2.sref === sref;
                })).length > 0;
            });
            if (angular.isDefined(leftMenu) && angular.isArray(leftMenu)) {
                var menuItems = leftMenu[0].elements.filter(function (menu2) {
                    return menu2.sref === sref;
                });
                if (angular.isDefined(menuItems) && angular.isObject(menuItems) && angular.isArray(menuItems) && menuItems.length === 1) {
                    return menuItems[0];
                }
            }
        };

        service.getMenuItemBySref = function (sref) {

            var item = undefined;

            function iterate(obj, sref) {
                for (var key in obj) {

                    if (typeof obj[key] === 'object') {
                        iterate(obj[key], sref);

                    } else if (key === 'sref' && obj[key] === sref) {
                        item = obj;
                    }

                }
            }

            if (angular.isDefined(service.currentModule) && angular.isDefined(service.currentModule.menu)) {
                iterate(service.currentModule.menu, sref);
            }
            return item;
        };

        service.hasPermissionsBySref = function (sref) {
            var menuItem = service.getMenuItemBySref(sref);
            var result = true;
            if (angular.isDefined(menuItem) && angular.isObject(menuItem) && Object.prototype.hasOwnProperty.call(menuItem, 'permissions')) {
                result = service.hasPermissions(menuItem.permissions);
            }
            return !!result;
        };

        service.getMenuItemOptionsBySref = function (sref) {
            var t = service.getMenuItemBySref(sref);
            var result = false;
            if (angular.isDefined(t) && Object.prototype.hasOwnProperty.call(t, 'screenOptions')) {
                result = t.screenOptions;
            }
            return result;
        };

        service.getScreenOptionBySref = function (sref, optionName, defaultValue) {
            var result = defaultValue;

            var t = service.getMenuItemOptionsBySref(sref);
            if (t && angular.isDefined(t[optionName])) {
                result = t[optionName];
            }
            return result;
        };

        service.isScreenEnabledBySref = function (sref) {
            return service.getScreenOptionBySref(sref, 'enabled', true);
        };

        return service;
    }]);
