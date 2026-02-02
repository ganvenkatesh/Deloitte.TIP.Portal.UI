(function () {
  'use strict';

  angular.module('tip.portal.components.aa.provisioning')
    .directive('tipProvisioningSearch',
      ['$stateParams', '$state', '$q', function ($stateParams, $state, $q) {
          return {
            restrict: 'E',
            templateUrl: 'tip.portal/components/tip.aa.components/provisioning/provisioning/directives/provisioning-search/provisioning-search.html',
            scope: {
              configuration: '=',
              fnFilter: '=',
              isDone: '='
            },
            controller: ['$scope', function ($scope) {
              var moduleDefer = $q.defer();
              $scope.selectedSearchType = $scope.configuration.searchOptions[0].value;
              $scope.changeSearchType = changeSearchType;
              $scope.onEnter = onEnter;
              $scope.search = function (searchText) {
                $scope.searchText = searchText;
                search();
              };

              $scope.moduleSelect = {
                change: search,
                dataBound: function() {
                  moduleDefer.resolve();
                }
              };

              $scope.searchTypeOptions = {
                dataTextField: 'label',
                dataValueField: 'value',
                valuePrimitive: true,
                change: function(){
                  if ($scope.selectedSearchType === 'provisioningStatus') {
                    $scope.selectedProvisioningStatus = 'awaitingApproval';
                    search();
                  } else { clearSearch(); }
                },
                dataSource: new kendo.data.DataSource({ data: $scope.configuration.searchOptions })
              };

              $scope.provisioningStatusOptions = {
                dataTextField: 'label',
                dataValueField: 'value',
                valuePrimitive: true,
                change: function(){
                  search();
                },
                dataSource: new kendo.data.DataSource({ data: $scope.configuration.searchOptionsProvisioningStatus })
              };

              init();

              function init () {
                if ($stateParams.queryString && $stateParams.type !== 'provisioningStatus') {
                  $scope.searchText = decodeURIComponent($stateParams.queryString);
                }else {
                  $scope.searchText = '';
                }
                if($stateParams.type){
                  $scope.selectedSearchType = $stateParams.type;
                }
                if($stateParams.module){
                  $scope.modulesSelectedId = $stateParams.module;
                }

                if($stateParams.type === 'provisioningStatus'){
                  $scope.selectedProvisioningStatus = $stateParams.queryString;
                }

                if($stateParams.queryString && $stateParams.type || $stateParams.module){
                  if($scope.searchText) {
                    $scope.searchText = $scope.searchText.replace(/%/g, '');
                  }else {
                    $scope.searchText = '';
                  }
                  if (isSearchAllowed()) {
                    search();
                  }
                }
              }

              // private search function
              function search() {
                if (isSearchAllowed()) {
                  moduleDefer.promise.then(function(){
                    if($scope.selectedSearchType !== 'provisioningStatus'){
                      $scope.fnFilter($scope.selectedSearchType, $scope.searchText, $scope.modulesSelectedId);
                    }else if($scope.selectedProvisioningStatus){
                      $scope.fnFilter($scope.selectedSearchType, $scope.selectedProvisioningStatus, $scope.modulesSelectedId);
                    }

                    $scope.isDone = true;
                  });
                }
              }

              function isSearchAllowed() {
                return $scope.searchText.length >= $scope.configuration.fieldConfig.minLength &&
                $scope.searchText.length <= $scope.configuration.fieldConfig.maxLength ||
                 $scope.selectedSearchType === 'provisioningStatus' && $scope.selectedProvisioningStatus;
              }

              function clearSearch() {
                $scope.searchText = '';
                $scope.isDone = false;
                $scope.$apply();
              }

              function onEnter(event, searchText){
			            if(event.which === 13) {
                  $scope.searchText = searchText;
			               	search();

			                event.preventDefault();
			            }
			        }

              function changeSearchType(){
                if($scope.selectedSearchType === 'provisioningStatus'){
                  $scope.selectedProvisioningStatus = 'awaitingApproval';
                  search();
                }
              }

            }]
          };
        }]);

})();
