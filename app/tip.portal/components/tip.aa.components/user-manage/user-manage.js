(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage', [
        'tip.portal.components.aa.event-emitter',
        'tip.portal.components.aa.handler',
        'tip.portal.components.aa.api',
        'tip.portal.components.aa.end-point',
        'tip.portal.components.aa.country-codes'
    ]).config(function ($stateProvider, portalConfigProvider) {
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState + '.aa.deloitte-user-details', {
            url: '/deloitte-user-details/:guid?type&queryString',
            template: '<tip-aa-deloitte-user-details></tip-aa-deloitte-user-details>',
            params: {
                tab: null
            }
        }).state(adminRootState + '.aa.non-deloitte-user-details', {
            url: '/non-deloitte-user-details/:guid?type&queryString&tab',
            template: '<tip-aa-non-deloitte-user-details></tip-aa-non-deloitte-user-details>',
            params: {
                tab: null
            }
        }).state(adminRootState + '.aa.non-deloitte-user-create', {
            url: '/non-deloitte-user-create',
            template: '<tip-aa-non-deloitte-user-create></tip-aa-non-deloitte-user-create>'
        });
    });
})();
