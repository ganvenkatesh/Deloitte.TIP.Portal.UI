(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group', [
        'tip.portal.components.aa.event-emitter',
        'tip.portal.components.aa.handler',
        'tip.portal.components.aa.api',
        'tip.portal.components.aa.end-point'
    ]).config(function ($stateProvider, portalConfigProvider) {
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();

        $stateProvider.state(adminRootState + '.aa.group-search', {
            url: '/group-search/:moduleId?queryString',
            template: '<tip-aa-group-search></tip-aa-group-search>'
        }).state(adminRootState + '.aa.group-manage', {
            url: '/group-manage/:moduleId/:groupId?queryString',
            template: '<tip-aa-group-manage></tip-aa-group-manage>'
        }).state(adminRootState + '.aa.group-create', {
            url: '/group-create/:moduleId?queryString',
            template: '<tip-aa-group-create></tip-aa-group-create>'
        });
    });
})();
