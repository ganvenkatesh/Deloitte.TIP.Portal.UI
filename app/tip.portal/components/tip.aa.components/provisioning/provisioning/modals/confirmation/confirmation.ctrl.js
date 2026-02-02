(function () {
    'use strict';

    angular.module('tip.portal.components.aa.provisioning').controller('tip.portal.components.aa.provisioning.ProvisioningConfirmationController', provisioningConfirmationController);

    provisioningConfirmationController.$inject = ['$scope'];

    function provisioningConfirmationController($scope) {
        $scope.cancel = function(){
        	$scope.confirmationWindow.close();
        };
    }
})();