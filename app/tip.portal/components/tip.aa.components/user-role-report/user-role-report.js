(function(){
	'use strict';

	angular.module('tip.portal.components.aa.user-role-report', [
		'tip.portal.components.aa.handler',
		'tip.portal.components.aa.end-point'
	]).config(function ($stateProvider, portalConfigProvider){
        var adminRootState = portalConfigProvider.getCurrentModuleAdminState();
        $stateProvider.state(adminRootState + '.aa.user-role-report', {
            url: '/user-role-report',
            template: '<div class="row">\n    <div class="col-md-12">\n        <h1>User-Role report</h1>\n    </div>\n</div>\n<tip-aa-user-role-report></tip-aa-user-role-report>'
        });
    });
})();
