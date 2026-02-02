(function () {
    'use strict';
    
    angular.module('tip.portal.components.aa.popup').controller('tip.portal.components.aa.popup.ChangeProviderController', ChangeProviderController);
  
    ChangeProviderController.$inject = [
      '$scope',
      '$q',
      'tip.portal.components.aa.end-point.end-point-service',
      'tip.portal.components.aa.event-emitter.eventEmitter',
      'tip.portal.components.aa.api.user-service',
      'tip.portal.components.aa.handler.errorService',
      'tipNotification',
      'tipSecurity',
      'localProviderId',
      'commonConfig'
    ];
  
    function ChangeProviderController (
      $scope,
      $q,
      apiService,
      eventEmitter,
      userService,
      errorService,
      tipNotification,
      tipSecurity,
      localProviderId,
      commonConfig) {

      var providerDefer = $q.defer();
      var dataItem;
      var prevSelectedProvider;
      var clientId;
      var clientType;
      
      $scope.hasManageProviderPermission = tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.READ_PROVIDER);
      $scope.closeWindow = function () {
        $scope.changeProviderWindow.close();
      };
      $scope.updateProvider = function() {
        $scope.updateProviderInProgress = true;
        
        userService.changeProvider(dataItem.id, $scope.provider.selectedProvider.providerId, dataItem.providerUserId).then(function() {
          $scope.changeProviderWindow.close();
          $scope.parentUpdate($scope.provider.selectedProvider.providerId, $scope.provider.selectedProvider.caption);
          tipNotification.showToasterMessage('Provider has been successfully changed', 'success');
        }).catch(function(e) {
          // show error
          errorService.handle(e);
        }).finally(function() {
          $scope.updateProviderInProgress = false;
        });
      };
      var providers = [];
      $scope.provider = {};
      var providerDataSource = new kendo.data.DataSource({
        type: 'odata-v4',
        transport: {
          read: {
            url: apiService.providers.get
          }
        },
        schema: {
          data: function (response) {
            providers = response.value;
            providerDefer.resolve();

            return response.value;
          }
        },
        sort: { field: 'name', dir: 'asc' }
      });
      
      
      if ($scope.hasManageProviderPermission) {
        providerDataSource.read();
      }

      $scope.providerOptions = {
        autoBind: true,
        placeholder: 'Select Provider ...',
        dataTextField: 'caption',
        dataValueField: 'providerId',
        template: function(item) {
          if(item.isDefault){
            return '<span style="font-weight: bold;">' + item.caption + '</span>';
          }else if(item.disabled){
            return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
          }else {
            return '<span>' + item.caption + '</span>';
          }
        },
        valueTemplate: function(item) {
          if(item.isDefault){
            return '<span style="font-weight: bold;">' + item.caption + '</span>';
          }else if(item.disabled){
            return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
          }else {
            return '<span>' + item.caption + '</span>';
          }
        },
        change: function() {
          prevSelectedProvider = $scope.provider.selectedProvider.providerId;
        },
        dataSource: new kendo.data.DataSource({ data: [] })
      };
      $scope.userTypes = {
        AA: 1,
        FEDERATED: 2
      };
      $scope.selectedUserType = $scope.userTypes.AA;
      $scope.userTypeChange = function(userType) {
        $scope.selectedUserType = userType;
        var data = [];
  
        providers
          .filter(function (provider){
            return $scope.listOfAssignedProviders.length ? $scope.listOfAssignedProviders[provider.providerId] : true;
          })
          .map(function (provider){
            if ($scope.listOfAssignedProviders[provider.providerId]){
              provider.disabled = !$scope.listOfAssignedProviders[provider.providerId].enabled;
              provider.isDefault = $scope.listOfAssignedProviders[provider.providerId].isDefault;
            }

            return provider;
          })
          .forEach(function(provider) {
            if(userType === $scope.userTypes.AA && provider.providerId === localProviderId) {
              data.push(provider);
            } else if(userType === $scope.userTypes.FEDERATED && provider.providerId !== localProviderId) {
              data.push(provider);
            }
          });
  
        if($scope.provider.selectedProvider && !data.some(function(item) {return item.providerId === $scope.provider.selectedProvider.providerId})) {
          $scope.provider.selectedProvider = data.filter(function(item) {return item.providerId === prevSelectedProvider})[0];
          !$scope.provider.selectedProvider && ($scope.provider.selectedProvider = data[0]);
        }
  
        $scope.providerOptions.dataSource = new kendo.data.DataSource({ data: data });
      };
      $scope.initialStateProviderId;
      eventEmitter.on($scope, 'change-provider-popup:open', function (data) {
        showListOfProvidersLoader();
        dataItem = data;
        $scope.initialStateProviderId = data.providerId;
        prevSelectedProvider = data.providerId;

        clientId = data.client;
        clientType = data.clientType;

        $scope.listOfAssignedProviders = {
          length: 0
        };
        
        $scope.provider.selectedProvider = {
          providerId: data.providerId
        };

        var mainPromise;
        if (!$scope.hasManageProviderPermission) {
          mainPromise = $q.all([providerDefer.promise]);
        } else {
          mainPromise = $q.all([clientProvidersDataSource.read(), providerDefer.promise]);
        }
          
        mainPromise.then(function() {
          setClientProviders();
          if (localProviderId === $scope.provider.selectedProvider.providerId) {
            $scope.userTypeChange($scope.userTypes.AA);
          } else {
            $scope.userTypeChange($scope.userTypes.FEDERATED);
          }
        }).finally(function(){
          $scope.showingListOfProvidersLoader = false;
        });
      });

      // assigned providers to client functionality
      var clientProvidersDataSource = new kendo.data.DataSource({
        type: 'odata-v4',
        transport: {
          read: {
            url: function () {
              return apiService.clientProviders.get + '(clientId=' + clientId + ',clientType=' + clientType + ')';
            }
          },
          parameterMap: commonConfig.fixODataV4FilterParameterMap
        },
        error: function (e) {
          if (!e || !e.xhr || e.xhr.status !== 200) {
            errorService.handle(e);
          }
        },
        schema: {
          model: {
            id: 'id'
          }
        },
        serverFiltering: true
      });
      $scope.listOfAssignedProviders = {
        length: 0
      };
      function showListOfProvidersLoader() {
        $scope.showingListOfProvidersLoader = true;
        $('.provider-list .k-i-arrow-s').addClass('k-loading');
      }
      function setClientProviders() {
        $scope.listOfAssignedProviders.length = clientProvidersDataSource.data().length;

        clientProvidersDataSource.data().forEach(function(item) {
          $scope.listOfAssignedProviders[item.providerId] = item;
        });
      }
    }
  })();
  