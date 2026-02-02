(function(){
	'use strict';

	angular.module('tip.portal.components.aa.provisioning', [
		'tip.portal.components.aa.event-emitter',
		'tip.portal.components.aa.handler',
		'tip.portal.components.aa.api',
		'tip.portal.components.aa.end-point'
	]).config(function ($stateProvider, portalConfigProvider){
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        
        $stateProvider.state(adminRootState + '.aa.provisioning', {
            url: '/provisioning?type&queryString&module',
            template: '<tip-aa-provisioning></tip-aa-provisioning>'
        });
    });
})();
