'use strict';

angular.module('tip.portal.components.navigation.top-menu')
	.directive('portalNavTop', ['tip.aa.oidc.authService', 'tip.portal.components.aa.service.dirty-checking', 'tip.portal.components.aa.event-emitter.eventEmitter',
		function (authService, dirtyChecking, eventEmitter) {
		return {
			restrict: 'E',
			templateUrl: 'tip.portal/components/navigation/top-menu/tip-nav-top.html',
			replace: true,
			scope: {
				showWrenchIcon: '=?',
				links: '='
			},
			controller: function ($scope, $rootScope, portalConfigManager, CONFIG, portalNavigation, $state, tipMessageBus, portalConfig, tipSecurity) {

				if (angular.isUndefined($scope.showWrenchIcon)) {
					$scope.showWrenchIcon = false;
				}
				if (angular.isUndefined($scope.showSearchIcon)) {
					$scope.showSearchIcon = false;
				}
                $scope.wrenchConfig = portalConfig.getAdminWrenchConfig();
                $scope.hasPermissions = function (menuItem) {
                    if (angular.isDefined(menuItem) && angular.isDefined(menuItem.permissions)) {
                        return portalNavigation.hasPermissions(menuItem.permissions);
                    } else return true;
                };

				$scope.goToAdminScreens = function(){
					$state.go(portalConfig.getCurrentModuleAdminState()).then(function () {
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'navigation.module.select',
							data: {module: portalNavigation.getCurrentModule()}
						});
					});
				};
                $scope.goTo = function(sref){
					$state.go(sref).then(function () {
						tipMessageBus.publish({
							module: 'tipui',
							channel: 'tipui',
							topic: 'navigation.module.select',
							data: {module: portalNavigation.getCurrentModule()}
						});
					});
				};

				$scope.getModuleLongName = function () {
                    var selectedModuleId = portalConfig.getCurrentModuleID();

                    $scope.userModules = portalNavigation.getUserModules();
                    $scope.currentModule = _.find($scope.userModules, function (module) {
                        return module.id === selectedModuleId;
                    }) ;

                    $scope.selectedModuleLongName = $scope.currentModule && $scope.currentModule.title ? $scope.currentModule.title : 'Unauthorized module';

                    if($scope.contextModuleName && $scope.contextModuleId && $scope.contextModuleId !== selectedModuleId) {
                        $scope.selectedModuleLongName = $scope.selectedModuleLongName + ' (' + $scope.contextModuleName + ')';
                    }
				};
				/* Setting module long name in branding bar */
				$scope.$on('tipui.nav-top.selected', function (event, data) {
					$scope.getModuleLongName();
                });
                
				var contextModuleNameMaxL = 60;
                $scope.$on('tipui.nav-top.set-module-context', function (event, data) {
                    // the maximum length of name is 60 symbols
                    $scope.contextModuleName = data.name.length > contextModuleNameMaxL ?
                        data.name.substr(0, contextModuleNameMaxL) + '...' :
                        data.name;
                    
					$scope.contextModuleId = data.id;
					$scope.getModuleLongName();
				});

				$scope.fullAccess = false;
				$scope.checkUserLoginStatus = function () {
					$scope.profile = authService.profile;
					$scope.userLoggedIn = angular.isDefined($scope.profile);
					$scope.isInternal = authService.isInternal;
					$scope.fullAccess = portalConfigManager.user.fullAccess;
				};
				//$scope.localhost = window.location.hostname === 'localhost';

				$scope.logout = function () {
				    if (portalConfig.getPostLogoutFunction() !== undefined) {
                        (portalConfig.getPostLogoutFunction())().then(function (result) {
                            console.log(result)
                            if (result === true) {
                                if(dirtyChecking.binded){
                                    eventEmitter.emit('stateChangeStart:dirty-checking', {callback: function(){
                                            authService.logOut();
                                        }});
                                }else {
                                    authService.logOut();
                                }
                            }
                        })
                    } else {
                        if(dirtyChecking.binded){
                            eventEmitter.emit('stateChangeStart:dirty-checking', {callback: function(){
                                    authService.logOut();
                                }});
                        }else {
                            authService.logOut();
                        }
                    }

				};
				$scope.isEllipsis = function (e) {
					$scope.isEllipsisActive = (e.currentTarget.offsetWidth + 2 < e.currentTarget.scrollWidth);
				};

			},
			link: function (scope) {
				scope.checkUserLoginStatus();
				scope.getModuleLongName();
			}
		};
	}]);
