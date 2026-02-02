(function(){
	'use strict';

	angular.module('tip.portal.components.aa.user-reporting', [
		'tip.portal.components.aa.handler',
		'tip.portal.components.aa.end-point'
	]).config(function ($stateProvider, portalConfigProvider){
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState + '.aa.user-reporting', {
            url: '/user-reporting',
            template: '<div class="row">\n    <div class="col-md-12">\n        <h1>User Reporting</h1>\n    </div>\n</div>\n<tip-aa-user-reporting></tip-aa-user-reporting>'
        });
    });
})();
