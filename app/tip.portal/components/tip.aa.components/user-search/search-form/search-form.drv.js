(function () {
    'use strict';

    angular.module('tip.portal.components.aa.search')
        .directive('tipAaUserSearchForm', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-search/search-form/search-form.html',
                scope: {
                    configuration: '=',
                    grids: '=',
                    searchType: '='
                },
                controller: ['$scope', '$stateParams', '$state', '$interval', 'tipGridCollection', 'portalConfig',
                    function ($scope, $stateParams, $state, $interval, tipGridCollection, portalConfig) {

                        $scope.showSeparator = false;
                        $scope.selectedEntityType = $scope.searchType;
                        var adminState = portalConfig.getCurrentModuleAdminState();
                        $scope.clearSearch = function () {
                            $scope.searchText = '';
                        };

                        $scope.search = function () {
                            if ($scope.searchType === 'deloitteUser') {
                                transitionTo(adminState + '.aa.deloitte-user-search', $scope.selectedSearchType.value, $scope.searchText);
                            } else {
                                transitionTo(adminState + '.aa.non-deloitte-user-search', $scope.selectedSearchType.value, $scope.searchText);
                            }

                            search();
                        };

                        if (angular.isDefined($scope.configuration.searchParams.entityType) && angular.isDefined($scope.configuration.searchParams.searchType) && angular.isDefined($scope.configuration.searchParams.text)) {
                            $scope.selectedEntityType = $scope.configuration.searchParams.entityType;
                            $scope.selectedSearchType = $scope.configuration.searchOptions[$scope.selectedEntityType].filter(function (item) {
                                return item.value === $scope.configuration.searchParams.searchType;
                            })[0];
                            $scope.searchText = $scope.configuration.searchParams.text;

                            $scope.search();
                        } else {
                            preselectSearchType();
                        }

                        if (!$scope.searchText && $stateParams.queryString) {
                            $scope.searchText = decodeURIComponent($stateParams.queryString);
                        }
                        if ($stateParams.type) {
                            $scope.selectedSearchType = $scope.configuration.searchOptions[$scope.selectedEntityType].filter(function (item) {
                                return item.value === $stateParams.type;
                            })[0];
                        }

                        if ($stateParams.queryString && $stateParams.type) {
                            search();
                        }

                        function search() {
                            $scope.searchText=_.escape($scope.searchText)
                            $scope.searchText = $scope.searchText.replace(/%/g, '');
                            if (isSearchAllowed()) {
                                $scope.$emit('tipui.search.performed', {
                                    selectedEntityType: $scope.selectedEntityType,
                                    selectedSearchType: $scope.selectedSearchType.value,
                                    searchText: $scope.searchText
                                });

                                $scope.showSeparator = true;

                                var stop = $interval(function () {
                                    var grid = tipGridCollection.get($scope.configuration[$scope.selectedEntityType + 'WidgetId']);
                                    if (grid) {
                                        grid.dataSource.filter(
                                            $scope.grids[$scope.selectedEntityType].filters[$scope.selectedSearchType.value].filter($scope.searchText)
                                        );
                                        $interval.cancel(stop);
                                    }
                                }, 10);
                            }
                        }

                        function preselectSearchType() {
                            $scope.selectedSearchType = $scope.configuration.searchOptions[$scope.selectedEntityType][0];
                        }

                        function isSearchAllowed() {
                            return $scope.searchText.length >= $scope.selectedSearchType.minLength && $scope.searchText.length <= $scope.selectedSearchType.maxLength;
                        }

                        function transitionTo(state, type, queryString) {
                            $state.transitionTo(state,
                                {
                                    type: type,
                                    queryString: encodeURIComponent(queryString)
                                },
                                {
                                    location: true,
                                    inherit: true,
                                    relative: $state.$current,
                                    notify: false
                                }
                            );
                        }
                    }]
            };
        });

})();
