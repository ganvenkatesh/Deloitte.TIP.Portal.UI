'use strict';

angular
    .module('tip.portal.components.navigation.footer')
    .service('portalFooter', [
        'CONFIG',
        '$http',
        '$q',
        '$uibModal',
        'portalNavigation',
        'tip.aa.oidc.authService',
        'portalConfigManager',
        'portalConfig',
        'tip.portal.components.common-error-handling.service',
        function (
            CONFIG,
            $http,
            $q,
            $uibModal,
            portalNavigation,
            authService,
            portalConfigManager,
            portalConfig,
            errorHandler
        ) {

            var service = {};
            service.privacyStatements = [];
            service.termsOfUserStatements = [];

            function decodeHtml(html) {
                var txt = angular.element('<textarea></textarea>');
                var sanitizedHTML = errorHandler.sanitizeHTML(html);
                txt.html(sanitizedHTML);
                return txt.val();
            }

            service.init = function () {

            };

            service.getAllPrivacyStatements = function () {
                return $http({
                    method: 'GET',
                    async: true,
                    url: CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/privacyStatements',
                    headers: {'Content-Type': 'application/json; charset=UTF-8'}
                });
            };

            service.getAllTermsOfUseStatements = function (id) {
                var defer = $q.defer();

                if (service.tou) {
                    defer.resolve(service.tou);
                } else {
                    return $http({
                        method: 'GET',
                        async: true,
                        url: CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/termsOfUse',
                        headers: {'Content-Type': 'application/json; charset=UTF-8'}
                    }).then(function (res) {
                        service.tou = res.data.value;
                        return service.tou;
                    });
                }

                return defer.promise;
            };

            service.getPrivacyStatement = function (id) {
                return $http({
                    method: 'GET',
                    async: true,
                    url: CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/privacyStatements(' + id + ')',
                    headers: {'Content-Type': 'application/json; charset=UTF-8'}
                });
            };

            service.getTermsOfUseStatement = function (id) {
                return $http({
                    method: 'GET',
                    async: true,
                    url: CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/termsOfUse(' + id + ')',
                    headers: {'Content-Type': 'application/json; charset=UTF-8'}
                });
            };

            service.initTOU = function () {
                var acceptDefer = $q.defer();

                var touId = undefined;
                var displayText = undefined;
                var touObject = undefined;

                var termsOfUseArray = portalNavigation.getCurrentModule() ? portalNavigation.getCurrentModule().config && portalNavigation.getCurrentModule().config.termsOfUse : [];

                touObject = _.find(termsOfUseArray, {clientId: authService.profile.aud});

                if (touObject) {
                    service.getTermsOfUseStatement(touObject.id).then(function (tou) {
                        service.tou = tou.data;
                        touId = tou.data.id;
                        displayText = decodeHtml(tou.data.text);
                        if (tou.data.id) {

                            if (displayText) {
                                $uibModal.open({
                                    animation: false,
                                    backdrop: false,
                                    template: '<div class="modal-header"><h2 class="modal-title">Terms of Use</h2></div>' +
                                    '<div class="modal-body">' + displayText + '</div>' +
                                    '<div class="modal-footer" ng-class="modalFooterClass">' +
                                    '<button class="btn btn-primary" type="button" ng-click="accept()" ng-disabled="!allowedActions">Accept</button>' +
                                    '<button class="btn btn-secondary" type="button" ng-click="cancel()" ng-disabled="!allowedActions">Cancel</button>' +
                                    '</div>',
                                    controller: function ($scope, $uibModalInstance) {
                                        $scope.allowedActions = true;
                                        $scope.cancel = function () {
                                            $scope.allowedActions = false;
                                            authService.logOut();
                                        };
                                        $scope.accept = function () {
                                            $scope.allowedActions = false;

                                            $http.post(
                                                CONFIG.SET_OF_URLS.ANA_ENDPOINT + '/api/v1/self/acceptTermsOfUse',
                                                {termsOfUseId: touId}
                                            ).then(function () {
                                                //authService.apiEndPoint = apiEndPoint;
                                                $uibModalInstance.dismiss('cancel');
                                                acceptDefer.resolve();
                                            });
                                        };
                                    }
                                });
                            }
                        } else {
                            acceptDefer.resolve();
                        }
                    });
                }
                else {
                    acceptDefer.resolve();
                }


                return acceptDefer.promise;
            };

            return service;
        }]);
