(function(){
	'use strict';

	angular.module('tip.portal.components.aa.search', [
		'tip.portal.components.aa.event-emitter',
		'tip.portal.components.aa.handler',
		'tip.portal.components.aa.end-point'
    ]).config(function ($stateProvider, portalConfigProvider){
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState+'.aa.deloitte-user-search', {
            url: '/deloitte-user-search?type&queryString',
            template: '<div class="row">\n    <div class="col-md-12">\n        <h1>Manage Deloitte Users</h1>\n    </div>\n</div>\n<tip-aa-user-search search-type="\'deloitteUser\'"></tip-aa-user-search>'
        }).state(adminRootState+'.aa.non-deloitte-user-search', {
            url: '/non-deloitte-user-search?type&queryString',
            template: '<div class="row">\n    <div class="col-md-12">\n        <h1>Manage Non-Deloitte Users</h1>\n    </div>\n</div>\n<tip-aa-user-search search-type="\'nonDeloitteUser\'"></tip-aa-user-search>'
        });
    });
})();
