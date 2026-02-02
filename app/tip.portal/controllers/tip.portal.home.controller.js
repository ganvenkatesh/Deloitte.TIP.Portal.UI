'use strict';

angular.module('tip.portal')
    .controller('HomeCtrl', [
        '$scope',
        'portalNavigation',
        '$window',
        '$state',
        '$location',
        '$rootScope',
        'tipMessageBus',
        'CONFIG',
        'portalConfigManager',
        'tipSecurity',
        function (
            $scope,
            portalNavigation,
            $window,
            $state,
            $location,
            $rootScope,
            tipMessageBus,
            CONFIG,
            portalConfigManager,
            tipSecurity
        ) {
            $scope.portalModule = {name: ''};
            $scope.modules = [];

            // var ADD_VERSION = {
            //     operator: 'or',
            //     permissions: [
            //         {
            //             action: tipSecurity.ACTION.READ,
            //             resourceType: tipSecurity.RESOURCE_TYPE.CLIENT
            //         }, {
            //             action: tipSecurity.ACTION.READ,
            //             resourceType: tipSecurity.RESOURCE_TYPE.CLIENT,
            //             securableType: tipSecurity.RESOURCE_TYPE.CLIENT,
            //             securableSet: ['465f2d48-151b-48bd-8ecd-695763149043']
            //         }
            //     ]
            // };
            // console.log(tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.ADMIN_SCREENS));
            // console.log(tipSecurity.checkPermissions(ADD_VERSION));

            $rootScope.$on('portalModuleManager:loaded', function () {

                setupLinks();
            });
            var setupLinks = function () {
                $scope.modules = [];
                var userModules = portalNavigation.getUserModules();
                angular.forEach(userModules, function (module) {
                    if (module.hasOwnProperty('quickLinks') && module.quickLinks.length > 0 && module.id !== 'c9a71a7e-d8c0-e3bf-9da4-d121fc22d799') {
                        $scope.modules.push(module);
                    }
                });

                $scope.modules.push(CONFIG.MODULES['c9a71a7e-d8c0-e3bf-9da4-d121fc22d799']);
            };

            $scope.openUrl = function (quickLink, module) {
                switch (quickLink.type) {
                    case 'EXTERNAL':
                        $window.open(quickLink.sref);
                        break;
                    case 'LOCATION_URL':
                        $location.url(quickLink.sref);
                        break;
                    case 'STATE':
                        //var prevModule = angular.copy(portalNavigation.getCurrentModule());
                        //portalNavigation.setCurrentModule(module);
                        $state.go(quickLink.sref).then(function () {
                            /*tipMessageBus.publish({
                                module: 'tipui',
                                channel: 'tipui',
                                topic: 'navigation.module.select',
                                data: {module: prevModule}
                            });*/
                        });
                        break;
                }
            };

            setupLinks();

        }]);
