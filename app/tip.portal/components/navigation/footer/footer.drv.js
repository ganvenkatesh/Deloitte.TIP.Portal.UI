'use strict';

angular.module('tip.portal.components.navigation.footer')
    .directive('portalFooter', ['$rootScope', '$uibModal', 'portalNavigation', 'CONFIG', '$state', 'tipMessageBus', 'tip.portal.components.common-error-handling.service',
        function ($rootScope, $uibModal, portalNavigation, CONFIG, $state, tipMessageBus, errorHandler) {
        return {
            restrict: 'E',
            templateUrl: 'tip.portal/components/navigation/footer/tip-footer.html',
            replace: true,
            scope: {},
            controller: function ($scope, portalFooter, portalConfig) {
                var vm = $scope;
                vm.module = portalNavigation.getCurrentModule();
                vm.termsOfUse = [];
                vm.privacy = [];
                vm.currentYear = new Date().getFullYear();
                vm.aboutUsLink = 'www.deloitte.com/about';

                $rootScope.$on('tipui.nav-module.selected', function (event, newModule) {
                    vm.module = newModule;
                });


                vm.getText = function () {
                    $rootScope.$watch('navigationInitialized', function (newValue) {
                        if (newValue === true) {
                            var module = portalNavigation.getCurrentModule();

                            portalFooter.getTermsOfUseStatement(module.termsOfUseId).then(function (terms) {
                                vm.termsOfUse = terms.data;
                            });
                            portalFooter.getPrivacyStatement(module.privacyStatementId).then(function (priv) {
                                vm.privacy = priv.data;
                            });

                        }
                    });
                };

                vm.goToContactUs = function () {
                    // var contactUstState = angular.isDefined(CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE) ? CONFIG.COMMON_ERROR_HANDLING.CONTACT_US_STATE : 'tip.support.contact-us';
                    // $state.go(contactUstState).then(function () {
                    //     tipMessageBus.publish({
                    //         module: 'tipui',
                    //         channel: 'tipui',
                    //         topic: 'navigation.module.select',
                    //         data: {module: portalNavigation.getCurrentModule()}
                    //     });
                    // });
                    var url = 'https://deloitteusmsp.service-now.com/taxsupport?id=csmtto_create_case&sys_id=9d703704979d6510332fb796f053af5b'
                    window.open(url);
                };

                vm.displayModal = function (type) {
                    // var prop = '';
                    var title = '';
                    var displayText = '';
                    if (type === 'TOU') {
                        // prop = 'termsOfUseId';
                        title = 'Terms of Use';
                        displayText = vm.decodeHtml(vm.termsOfUse.text);
                    }
                    else {
                        // prop = 'privacyStatementId';
                        title = 'Privacy';
                        displayText = vm.decodeHtml(vm.privacy.text);
                    }
                    $uibModal.open({
                        animation: false,
                        template: '<div class="modal-header"><i class="glyphish-close icon-sm tip-modal-close-button" role="button" ng-click="closeModal()" tabindex="0"></i><h2 class="modal-title">' + title + '</h2></div>' +
                        '<div class="modal-body">' + displayText + '</div>',
                        controller: function ($scope, $uibModalInstance) {
                            $scope.closeModal = function () {
                                $uibModalInstance.dismiss('cancel');
                            };
                        }
                    });
                };

                vm.decodeHtml = decodeHtml;
                vm.getText();

                function decodeHtml (html) {
                    var txt = angular.element('<textarea></textarea>');
                    var sanitizedHTML = errorHandler.sanitizeHTML(html);
                    txt.html(sanitizedHTML);
                    return txt.val();
                }
            }
        };
    }]);
