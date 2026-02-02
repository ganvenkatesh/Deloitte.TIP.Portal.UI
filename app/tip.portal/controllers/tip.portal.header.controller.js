(function () {
    'use strict';

    angular
        .module('tip.portal')
        .controller('tip.portal.header.controller', HeaderController);

    /** @ngInject */
    function HeaderController($scope, $location, CONFIG) {

        if (angular.isDefined(CONFIG.MODULES['c9a71a7e-d8c0-e3bf-9da4-d121fc22d799'])) {
            $scope.profileLinks = [].concat(CONFIG.MODULES['c9a71a7e-d8c0-e3bf-9da4-d121fc22d799'].profileLinks);
        }
        $scope.$on('portalModuleManager:loaded', function (event, module) {

            if (angular.isDefined(module.profileLinks) && module.title.toUpperCase() !== 'c9a71a7e-d8c0-e3bf-9da4-d121fc22d799') {
                $scope.profileLinks = [].concat(module.profileLinks);
            }

        })
    }
})();
