'use strict';

angular.module('tip.portal.components.navigation.top-menu')
	.directive('portalNavTopSec', function () {
		return {
			restrict: 'E',
			templateUrl: 'tip.portal/components/navigation/top-menu/tip-nav-top-sec.html',
			replace: true,
			scope: {
			},
			controller: function ($scope, $location, $rootScope, navTopFilterService, portalNavigation, $state, $window, tipMessageBus, tipPortalContextBar, portalConfig, tipSecurity, $timeout) {
				//Geting security trimmed modules for current user
				$scope.userModules = portalNavigation.getUserModules();
                $scope.currentState = portalNavigation.getCurrentState();

				//Default module is first module defined in CONFIG.MODULES
				$scope.activeModule = _.find($scope.userModules, function (module) {
                    return module.id === portalConfig.getCurrentModuleID() ;
                }) ;

				//Selecting top section menu items from Modules config
				$scope.currentTopMenuItems = portalNavigation.getCurrentTopMenuItems();
				$scope.currentLeftMenuItems = portalNavigation.getCurrentLeftMenuItems();

                $scope.itemSelect = function (item) {
                    $state.go(item.sref, item.params, item.stateOptions).then(function () {
                        $scope.currentState = portalNavigation.getCurrentState();
                        $scope.selectedSection = portalNavigation.getSelectedSection(item);
                        tipMessageBus.publish({
                            module: 'tipui',
                            channel: 'tipui',
                            topic: 'nav-menu-left.update',
                            data: {}
                        });
                    });
                };
                $scope.hasPermissions = function (menuItem) {
                    if (angular.isDefined(menuItem.permissions)) {
                        return tipSecurity.checkPermissions(menuItem.permissions);
                    } else return true;
                };

				if ($scope.currentModule && angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                        return module.id === portalConfig.getCurrentModuleID() ;
                    }))) {
					var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
					if (tipPortalContextBar.getSelectorsConfigs(_guid_).length > 0) {
						$scope.contextBar = true;
						$scope.contextBarIcon = true;
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'context-bar.toggle',
							data: $scope.contextBar
						});
					} else {
						$scope.contextBar = false;
						$scope.contextBarIcon = false;
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'context-bar.toggle',
							data: $scope.contextBar
						});
					}
				}

				tipMessageBus.subscribe({
					module: 'tipui',
					channel: 'tipui',
					topic: 'navigation.module.select',
                    callback: function (envelope, data) {
                        if (angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                                return module.id === portalConfig.getCurrentModuleID() ;
                            })))
                        {
                            var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id) ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);

                            if (tipPortalContextBar.getSelectorsConfigs(_guid_).length > 0) {
                                $scope.contextBar = true;
                                $scope.contextBarIcon = true;
                                tipMessageBus.publish({
                                    module: 'tipui',
                                    channel: 'tipui',
                                    topic: 'context-bar.toggle',
                                    data: $scope.contextBar
                                });
                            } else {
                                $scope.contextBar = false;
                                $scope.contextBarIcon = false;
                                tipMessageBus.publish({
                                    module: 'tipui',
                                    channel: 'tipui',
                                    topic: 'context-bar.toggle',
                                    data: $scope.contextBar
                                });
                            }
                            $scope.userModules = portalNavigation.getUserModules();
                            $scope.currentModule = portalNavigation.getCurrentModule() ;
                            $scope.currentTopMenuItems = portalNavigation.getCurrentTopMenuItems();
                        }

					}
				});

				$rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
                    if (angular.isDefined(_.find(portalNavigation.getUserModules(), function (module) {
                            return module.id === portalConfig.getCurrentModuleID() ;
                        }))) {
                        if (oldValue === false && newValue === true) {

                            var _guid_ = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ? portalNavigation.getCurrentModule().id : tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
                            if (tipPortalContextBar.getSelectorsConfigs(_guid_).length > 0) {
                                $scope.contextBar = true;
                                $scope.contextBarIcon = true;
                                tipMessageBus.publish({
                                    module: 'tipui',
                                    channel: 'tipui',
                                    topic: 'context-bar.toggle',
                                    data: $scope.contextBar
                                });
                            } else {
                                $scope.contextBar = false;
                                $scope.contextBarIcon = false;
                                tipMessageBus.publish({
                                    module: 'tipui',
                                    channel: 'tipui',
                                    topic: 'context-bar.toggle',
                                    data: $scope.contextBar
                                });
                            }
                        }
                        $scope.userModules = portalNavigation.getUserModules();
                        $scope.currentModule = portalNavigation.getCurrentModule() ;
                        $scope.currentTopMenuItems = portalNavigation.getCurrentTopMenuItems();
                    }

				});

				/*  set up listners for context bar disable/enable events */

				tipMessageBus.subscribe({
					module: 'tipui',
					channel: 'tipui',
					topic: 'context-bar.disable',
                    callback: function (envelope, data) {
						$scope.contextBar = false;
						$scope.contextBarIcon = false;
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'context-bar.toggle',
							data: $scope.contextBar
						});
					}
				});

				tipMessageBus.subscribe({
					module: 'tipui',
					channel: 'tipui',
					topic: 'context-bar.enable',
                    callback: function (envelope, data) {
						$scope.contextBar = true;
						$scope.contextBarIcon = true;
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'context-bar.toggle',
							data: $scope.contextBar
						});
					}
				});

				$scope.$location = $location;

				/*$scope.$on('tipui.nav-module.selected', function (event, module) {

				 tipMessageBus.publish({
				 module: 'tipui',
				 channel: 'tipui',
				 topic: 'navigation.module.select',
				 data: {module: portalNavigation.getCurrentModule()}
				 });


				 });*/

				$scope.$on('tipui.nav-module.update', function (event) {
					$scope.userModules = portalNavigation.getUserModules();
				});

				/*$scope.$watch(function(){
				 return navTopFilterService.getFilterIconFlag();
				 }, function (val) {
				 $scope.showFilterIcon = val;
				 });*/

				$scope.toggleContextBar = function () {

					$scope.contextBar = !$scope.contextBar;
					tipMessageBus.publish({
						module: 'tipui',
						channel: 'tipui',
						topic: 'context-bar.toggle',
						data: $scope.contextBar
					});
					$rootScope.$broadcast('tipui.nav-top-filter.toggle',$scope.contextBar);

				};

				/* switch functionality */
				$scope.selectModule = function (module) {
                    $window.open(module.sref, '_self');
					/*switch (module.type) {
						case 'MODULE_DOMAIN':
							$window.open(module.sref, '_self');
							break;
						case 'MODULE_EXTERNAL':
							$window.open(module.url, '_blank');
							break;
						default:
							var prevModule = angular.copy(portalNavigation.getCurrentModule());
							$scope.currentModule = module;
							$scope.currentTopMenuItems = module.menu;
                            portalNavigation.setCurrentModule(module);
							$state.go(module.sref).then(function () {
                                portalNavigation.selectTopMenu(portalNavigation.getCurrentTopMenuItems()[Object.keys(portalNavigation.getCurrentTopMenuItems())[0]]);
								tipMessageBus.publish({
									module: 'tipui',
									channel: 'tipui',
									topic: 'navigation.module.select',
									data: {module: prevModule}
								});
								$rootScope.$broadcast('tipui.nav-module.selected',module);
							});
							break;
					}*/
				};

				$scope.selectTopMenu = function (topMenuItem) {
                    //$state.go(topMenuItem.sref,topMenuItem.params, topMenuItem.stateOptions).then(function () {
                        portalNavigation.selectTopMenu(topMenuItem);
                        $scope.currentLeftMenuItems = portalNavigation.getCurrentLeftMenuItems();
                        /*$rootScope.$broadcast('tipui.nav-top.selected',topMenuItem);
                        tipMessageBus.publish({
                            module: 'tipui',
                            channel: 'tipui',
                            topic: 'navigation.top.select',
                            data: {topMenu:topMenuItem}
                        });*/
                    //});
				};
                $scope.selectAndNavigateToTopMenu = function (topMenuItem) {
                    $state.go(topMenuItem.sref,topMenuItem.params, topMenuItem.stateOptions).then(function () {
                        portalNavigation.selectTopMenu(topMenuItem);

                        $rootScope.$broadcast('tipui.nav-top.selected',topMenuItem);
                        tipMessageBus.publish({
                            module: 'tipui',
                            channel: 'tipui',
                            topic: 'navigation.top.select',
                            data: {topMenu:topMenuItem}
                        });
                    });
				};

				$scope.redirectToServiceNow = function (url) {
					window.open(url);
				}


				$scope.isActive = function (topMenu) {
					if (!portalNavigation.getSelectedTopMenu()) {
						return false;
					} else {
						return portalNavigation.getSelectedTopMenu().sref === topMenu.sref;
					}
				};

				/*$scope.$on('MODULE_CHANGED', function(event, module){
					$scope.selectModule(module);
				});*/

			}
		};
	});
