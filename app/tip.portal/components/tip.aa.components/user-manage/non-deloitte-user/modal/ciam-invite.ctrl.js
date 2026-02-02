(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group').controller('tip.portal.components.aa.user-manage.CiamInviteController', CiamInviteController);

    CiamInviteController.$inject = ['$scope', 'tip.portal.components.aa.country-codes.country-codes-service', 'tip.portal.components.aa.api.user-service', 'tipNotification'
    ];

    function CiamInviteController($scope, countryCodesService, userService, tipNotification) {
        $scope.languageOptions = countryCodesService.getCiamLanguageOptions();
        $scope.invite = angular.copy($scope.userDetails.ciamUser);
        $scope.closeWindow = function () {
            $scope.ciamInviteWindow.close();
            $scope.invite = angular.copy($scope.userDetails.ciamUser);
        };
        $scope.send = function() {
            userService.sendCiamInvite($scope.userDetails.id, $scope.invite)
                .then(function() {
                    tipNotification.showToasterMessage('CIAM invite has been sent successfully', 'success');
                    $scope.userDetails.ciamUser = angular.copy($scope.invite);
                    $scope.closeWindow();
                })
                .catch(function (error) {
                    error = error.error ? error.error.message : 'Server error';
                    tipNotification.showToasterMessage(error, 'error');
                });
        }
    }
})();
