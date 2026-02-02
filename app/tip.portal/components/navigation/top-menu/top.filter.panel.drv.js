'use strict';

angular.module('tip.portal.components.navigation.top-menu')
	.directive('portalNavTopFilterPanel', ['$compile', 'navTopFilterService', function ($compile, navTopFilterService) {
		return {
			restrict: 'E',
			templateUrl: 'tip.portal/components/navigation/top-menu/tip-nav-top-filter-panel.html',
			replace: true,
			transclude: true,
			scope: {
				filterDirective: '@?',
				filterDirectiveParams: '=?'
			},
			link: function(scope, element) {
				var generatedTemplate = '';
				if (scope.filterDirective) {
					generatedTemplate = '<' + scope.filterDirective + ' ';
					if (angular.isDefined(scope.filterDirectiveParams)) {
						angular.forEach(scope.filterDirectiveParams, function(param, index) {
							generatedTemplate += index + '="' + param + '" ';
						});
					}
					generatedTemplate += '></' + scope.filterDirective + '>';
					navTopFilterService.setFilterIconFlag(true);
				}
				element.append($compile(generatedTemplate)(scope));
			},
			controller: function ($scope, $rootScope, $location) {
				$scope.$location = $location;
				$scope.$on('tipui.nav-top-filter.toggle', function (event, newValue) {
					$scope.filterMenu = newValue;
				});

			}
		};
	}]);
