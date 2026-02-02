'use strict';

angular.module('tip.portal.components.navigation.left-menu')
    .directive('portalLeftMenu', [
        'portalNavigation',
        '$animate',
        '$document',
        // 'tipMessageBus',
        'tipPortalContextBar',
        '$timeout',
        // '$window',
        '$rootScope',
        '$stateParams',
        'portalConfig',
        'tipSecurity',
        function (
            portalNavigation,
            $animate,
            $document,
            // tipMessageBus,
            tipPortalContextBar,
            $timeout,
            // $window,
            $rootScope,
            $stateParams,
            portalConfig,
            tipSecurity) {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/navigation/left-menu/tip-menu-left.html',
                replace: true,
                scope: {},
                controller: function ($scope, $state, tipMessageBus) {

                    $scope.currentState = portalNavigation.getCurrentState();
                    $scope.isLeftMenuCollapsed = {};
                    $scope.sidebarLeftOpen = false;
                    $scope.tipLeftMenuOptions = {};

                    // $scope.getHrefByState = function (state) {
                    //     return $state.href(state, {absolute: true});
                    // };
                    var currentModule;


                    $scope.hasPermissions = function (menuItem) {
                        if (angular.isDefined(menuItem.permissions)) {
                            return tipSecurity.checkPermissions(menuItem.permissions);
                        } else {
                            return true;
                        }
                    };

                    // angular.element($window).bind('resize', function () {
                    //     $scope.updateMenu();
                    //     // manuall $digest required as resize event
                    //     // is outside of angular
                    //     $scope.$digest();
                    // });


                    $scope.$on('tipui.nav-menu-left.update', function () {
                        $timeout(function () {
                            $scope.updateMenu();
                        }, 100);
                    });

                    tipMessageBus.subscribe({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'nav-menu-left.update',
                        callback: function (envelope, data) {
                            $timeout(function () {
                                $scope.updateMenu();
                            }, 100);
                        }
                    });

                    tipMessageBus.subscribe({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'context-bar.toggle',
                        callback: function (envelope, data) {
                            $scope.filterMenuShow = data;
                            $timeout(function () {
                                $scope.updateMenu();
                            }, 100);
                        }
                    });

                    tipMessageBus.subscribe({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'navigation.module.select',
                        callback: function (envelope, data) {
                            var hasCurrentModule = angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                                return module.id === portalConfig.getCurrentModuleID();
                            }));
                            if (hasCurrentModule) {
                                $scope.currentState = portalNavigation.getCurrentState();
                                currentModule = portalNavigation.getCurrentModule();
                                var id = portalNavigation.getCurrentModule().id;
                                var selectorConfigs = tipPortalContextBar.getSelectorsConfigs(id);
                                var _guid_ = (selectorConfigs && selectorConfigs.length) ? id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
                                /* Initial set up of context bar regarding of configured selectors */
                                if (_guid_) {
                                    var menuItems = tipPortalContextBar.getSelectorsConfigs(_guid_);
                                    $scope.filterMenuShow = menuItems && menuItems.length;
                                }
                                $scope.tipLeftMenuOptions = portalNavigation.getCurrentLeftMenuItems();
                                $scope.sidebarLeftOpen = Object.keys($scope.tipLeftMenuOptions).length !== 0;
                                $scope.selectedSection = angular.isUndefined($scope.selectedSection) && angular.isDefined(portalNavigation.getSelectedTopMenu()) &&
                                angular.isDefined(portalNavigation.getSelectedTopMenu().leftMenu) ? portalNavigation.getSelectedSection(portalNavigation.getSelectedTopMenu().leftMenu[0].elements[0]) : $scope.selectedSection;
                                $timeout(function () {
                                    $scope.updateMenu();
                                }, 100);
                            }
                        }
                    });
                    $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
                        if (newValue === true && angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                            return module.id === portalConfig.getCurrentModuleID();
                        }))) {
                            $scope.currentState = portalNavigation.getCurrentState();
                            currentModule = portalNavigation.getCurrentModule();
                            /* Initial set up of context bar regarding of configured selectors */
                            var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
                            /* Initial set up of context bar regarding of configured selectors */
                            $scope.filterMenuShow = tipPortalContextBar.getSelectorsConfigs(_guid_).length > 0;
                            $scope.tipLeftMenuOptions = portalNavigation.getCurrentLeftMenuItems();

                            $scope.sidebarLeftOpen = Object.keys($scope.tipLeftMenuOptions).length !== 0;
                            //$scope.state = $scope.sidebarLeftOpen;
                            $scope.selectedSection = angular.isUndefined($scope.selectedSection) && angular.isDefined(portalNavigation.getSelectedTopMenu()) &&
                            angular.isDefined(portalNavigation.getSelectedTopMenu().leftMenu) ? portalNavigation.getSelectedSection(portalNavigation.getSelectedTopMenu().leftMenu[0].elements[0]) : $scope.selectedSection;
                            $timeout(function () {
                                $scope.updateMenu();
                            }, 100);
                        }

                    });

                    tipMessageBus.subscribe({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'navigation.top.select',
                        callback: function (envelope, data) {
                            if (angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                                return module.id === portalConfig.getCurrentModuleID();
                            }))) {
                                $scope.currentState = portalNavigation.getCurrentState();
                                $scope.tipLeftMenuOptions = portalNavigation.getCurrentLeftMenuItems();
                                $scope.sidebarLeftOpen = $scope.state !== undefined ? $scope.state : Object.keys($scope.tipLeftMenuOptions).length !== 0;
                                $scope.selectedSection = angular.isDefined(portalNavigation.getSelectedTopMenu()) && angular.isDefined(data.topMenu.leftMenu) ? portalNavigation.getSelectedSection(data.topMenu.leftMenu[0].elements[0]) : {};
                                $timeout(function () {
                                    $scope.updateMenu();
                                }, 100);
                            }
                        }
                    });

                    $scope.isMenuItemSelected = function (menuItem) {
                        if (menuItem.params) {
                            var obj = {};
                            for (var key in menuItem.params) {
                                obj[key] = $stateParams[key];
                            }
                            return angular.equals(obj, menuItem.params);
                        }
                        return true;
                    };

                    $scope.toggleLeftMenuGroupState = function (e, group) {
                        var groupKey = '';
                        if (angular.isDefined(group.sectionTitle)) {
                            groupKey = group.sectionTitle;
                        } else {
                            groupKey = group.title;
                            group.sectionTitle = groupKey;
                        }
                        $scope.isLeftMenuCollapsed[groupKey] = !$scope.isLeftMenuCollapsed[groupKey];
                    };

                    $scope.toggleLeftMenuState = function () {
                        $scope.sidebarLeftOpen = !$scope.sidebarLeftOpen;
                        //$scope.updateMenu('tipui.nav-left.toggle');
                        $timeout(function () {
                            $scope.updateMenu('tipui.nav-left.toggle');
                        }, 100);
                        $scope.state = $scope.sidebarLeftOpen;
                    };

                    $scope.itemSelect = function (item) {
                        $state.go(item.sref, item.params, item.stateOptions).then(function () {
                            $scope.currentState = portalNavigation.getCurrentState();
                            $scope.selectedSection = portalNavigation.getSelectedSection(item);
                            $timeout(function () {
                                $scope.updateMenu();
                            }, 100);
                        });
                    };


                    /**
                     * Watch on external changes of current state and update $scope.currentState
                     */
                    $scope.$watch(function () {
                        return portalNavigation.getCurrentState();
                    }, function () {
                        $scope.currentState = portalNavigation.getCurrentState();
                    });
                },
                link: function (scope, element) {
                    $animate.enabled(true);
                    var contextbar = $document[0].querySelector('.context-bar.navbar.navbar-fixed-top');


                    scope.updateMenu = updateMenu;

                    function updateMenu(event) {
                        if (!!scope.isLeftMenuCollapsed[portalNavigation.getSelectedSection().title]) {
                            scope.isLeftMenuCollapsed[portalNavigation.getSelectedSection().title] = !scope.isLeftMenuCollapsed[portalNavigation.getSelectedSection().title];
                        }

                        if (event && event !== 'tipui.nav-left.toggle' && scope.state === false) {
                            scope.sidebarLeftOpen = !scope.sidebarLeftOpen;
                            event = 'tipui.nav-left.toggle';
                        }

                        if ((event && event !== 'tipui.nav-left.toggle') || scope.state === undefined) {
                            scope.sidebarLeftOpen = Object.keys(scope.tipLeftMenuOptions).length !== 0;
                        }
                        //scope.selectedSection = portalNavigation.getSelectedSection();
                        var item = portalNavigation.getMenuItemBySref(scope.currentState.name);
                        if (Object.keys(scope.tipLeftMenuOptions).length !== 0 && (item && item.leftMenuVisible !== undefined)) {
                            var leftMenuPresent = item.leftMenuVisible;
                        } else {
                            var leftMenuPresent = Object.keys(scope.tipLeftMenuOptions).length !== 0;
                        }

                        if (leftMenuPresent && !scope.filterMenuShow) {
                            $animate.removeClass(element, 'hidden').then(function () {
                                $animate.removeClass($document[0].body, 'filter-bar-visible-1 filter-bar-visible-2 left-side-nav-hidden').then(function () {
                                    $animate.addClass($document[0].body, 'filter-bar-hidden left-side-nav-visible');
                                    $animate.removeClass(angular.element('.left-sidebar'), 'sidebar-left-hidden').then(function () {
                                        $animate.addClass(angular.element('.left-sidebar'), 'sidebar-left-visible');
                                    });
                                });
                            });

                        } else if (leftMenuPresent && scope.filterMenuShow) {
                            $timeout(function () {
                                if (contextbar !== null && contextbar.offsetHeight > 80) {
                                    $animate.removeClass(element, 'hidden').then(function () {
                                        $animate.removeClass($document[0].body, 'filter-bar-hidden filter-bar-visible-1 left-side-nav-hidden').then(function () {
                                            $animate.addClass($document[0].body, 'filter-bar-visible-2 left-side-nav-visible');
                                        });

                                    });
                                } else {
                                    $animate.removeClass(element, 'hidden').then(function () {
                                        $animate.removeClass($document[0].body, 'filter-bar-hidden filter-bar-visible-2 left-side-nav-hidden').then(function () {
                                            $animate.addClass($document[0].body, 'filter-bar-visible-1 left-side-nav-visible');
                                        });
                                    });
                                }
                                $animate.removeClass(angular.element('.left-sidebar'), 'sidebar-left-hidden').then(function () {
                                    $animate.addClass(angular.element('.left-sidebar'), 'sidebar-left-visible');
                                });
                                /* Uncomment when context bar presets functionality will be enabled */
                                //$animate.addClass(angular.element('tip-context-bar-presets').parent(), 'context-bar-presets-popover');
                            });

                        } else if (!leftMenuPresent && !scope.filterMenuShow) {
                            $animate.addClass(element, 'hidden').then(function () {
                                $animate.removeClass($document[0].body, 'filter-bar-visible-1 filter-bar-visible-2 left-side-nav-visible').then(function () {
                                    $animate.addClass($document[0].body, 'filter-bar-hidden left-side-nav-hidden');
                                    $animate.removeClass(angular.element('.left-sidebar'), 'sidebar-left-visible').then(function () {
                                        $animate.addClass(angular.element('.left-sidebar'), 'sidebar-left-hidden');
                                    });
                                });
                            });
                        } else if (!leftMenuPresent && scope.filterMenuShow) {
                            $timeout(function () {
                                if (contextbar !== null && contextbar.offsetHeight > 80) {
                                    $animate.addClass(element, 'hidden').then(function () {
                                        $animate.removeClass($document[0].body, 'filter-bar-hidden filter-bar-visible-1 left-side-nav-visible').then(function () {
                                            $animate.addClass($document[0].body, 'filter-bar-visible-2 left-side-nav-hidden');
                                        });
                                    });
                                } else {
                                    $animate.removeClass(element, 'hidden').then(function () {
                                        $animate.removeClass($document[0].body, 'filter-bar-hidden filter-bar-visible-2 left-side-nav-visible').then(function () {
                                            $animate.addClass($document[0].body, 'filter-bar-visible-1 left-side-nav-hidden');
                                        });

                                    });
                                }
                                $animate.removeClass(angular.element('.left-sidebar'), 'sidebar-left-visible').then(function () {
                                    $animate.addClass(angular.element('.left-sidebar'), 'sidebar-left-hidden');
                                });
                                /* Uncomment when context bar presets functionality will be enabled */
                                //$animate.addClass(angular.element('tip-context-bar-presets').parent(), 'context-bar-presets-popover');
                            });
                        }

                        if (leftMenuPresent) {
                            if (scope.sidebarLeftOpen) {
                                $animate.removeClass($document[0].body, 'sidebar-left-closed').then(function () {
                                    $animate.addClass($document[0].body, 'sidebar-left-open');
                                });
                            }
                            else {
                                $animate.removeClass($document[0].body, 'sidebar-left-open').then(function () {
                                    $animate.addClass($document[0].body, 'sidebar-left-closed');
                                });
                            }
                        }
                    }
                }
            };
        }]);
