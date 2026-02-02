(function(){
	'use strict';

	angular.module('tip.portal.components.aa.role', [
		'tip.portal.components.aa.event-emitter',
		'tip.portal.components.aa.handler',
		'tip.portal.components.aa.api',
		'tip.portal.components.aa.end-point',
        'tip.portal.components.aa.restrictions-manage'
    ]).config(function ($stateProvider, portalConfigProvider){
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState+'.aa.role-search', {
            url: '/role-search/:moduleId',
            template: '<tip-aa-role-search></tip-aa-role-search>'
        }).state(adminRootState+'.aa.role-manage', {
            url: '/role-manage/:moduleId/:roleId?queryString',
            template: '<tip-aa-role-manage></tip-aa-role-manage>'
        }).state(adminRootState+'.aa.role-create', {
            url: '/role-create/:moduleId?queryString',
            template: '<tip-aa-role-manage></tip-aa-role-manage>'
        });

    });
})();
