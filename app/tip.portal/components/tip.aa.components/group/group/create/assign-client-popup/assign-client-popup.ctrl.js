(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group').controller('tip.portal.components.aa.group.AssignClientController', AssignClientController);

    AssignClientController.$inject = ['$scope', '$timeout', '$q', 'tip.portal.components.aa.event-emitter.eventEmitter', 'tip.portal.components.aa.group.config-service'];

    function AssignClientController($scope, $timeout, $q, eventEmitter, configService) {
        $scope.selectedRows = {};
        $scope.clientSelected = false;

        eventEmitter.on($scope, 'assign-client-popup:open', function () {
            if ($scope.group.client.clientData) {
                for (var row in $scope.selectedRows) {
                    delete $scope.selectedRows[row];
                }

                $scope.selectedRows[$scope.group.client.clientData.id] = $scope.group.client.clientData;
            }
        });

        configService.init({
            selectClient: function (dataItem) {
                $scope.clientSelected = true;

                $timeout(function () {
                    for (var row in $scope.selectedRows) {
                        if (row !== dataItem.id) {
                            delete $scope.selectedRows[row];
                        }
                    }

                    $scope.selectedRows[dataItem.id] = dataItem;
                });
            }
        });

        $scope.$on('tipui.search.entityTypes.changed',
            function (event, options) {
                $scope.clientType = options.selectedEntityTypes;

                $scope.selectedRows = {};
                $scope.clientSelected = false;
            });

        var clientDS_defer = $q.defer();
        var clientDS_promise = clientDS_defer.promise;
        var clientDataSource = configService.grids.globalClient.dataSource;
        clientDataSource.bind('requestEnd', function (e) {
            setTimeout(function () {
                clientDS_defer.resolve(clientDataSource.data());
            });
        });

        $scope.grids = configService.grids;
        $scope.formConfiguration = configService.formConfiguration;
        $scope.clientType = configService.formConfiguration.defaultSelectedSearchTypes;
        clientDS_promise.then(function (data) {
            if ($scope.isNDUandNotTA && data.length === 1) {
                $scope.selectedRows[data[0].id] = data[0];
                $scope.group.client.clientData = data[0];
                $scope.group.forceDisableAssignClient = true;
            }

            $scope.group.client.loaded = true;
        });

        $scope.closeWindow = function () {
            $scope.assignClientWindow.close();
        };

        $scope.assignClient = function () {
            for (var row in $scope.selectedRows) {
                $scope.group.client.clientData = $scope.selectedRows[row];
                switch ($scope.clientType) {
                    case 'globalClient':
                        $scope.group.client.clientData.clientType = 1;
                        break;
                    case 'localClient':
                        $scope.group.client.clientData.clientType = 2;
                        break;
                    default:
                        $scope.group.client.clientData.clientType = 1;
                }
            }

            $scope.closeWindow();
        };
    }
})();
