'use strict';

angular.module('tip.portal.components.common-error-handling',[])
	.config(Config)
	.run(Run);

Config.$inject = ['$stateProvider', '$httpProvider', 'CONFIG'];
function Config($stateProvider, $httpProvider, CONFIG) {

	/* Handle error only if CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE is defined */
	if (angular.isDefined(CONFIG.COMMON_ERROR_HANDLING) && angular.isDefined(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE)) {

		$stateProvider
			.state(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE, {
				url: '/error',
				template: '<div>' +
				'<div class="http-error-content">' +
				'<div class="row http-error-status">{{error.status}}</div>' +
				'<div class="row http-error-title">{{error.title}}</div>' +
				'<div class="row http-error-description">{{error.description}} <a ng-if="isContactUsDefined()" ng-click="contactUs()">{{error.contactUsLink}}</a><span ng-if="!isContactUsDefined()">{{error.contactUsLink}}</span></div><br/>' +
				'<div class="row http-error-description">' +
                '<span ng-show="goHomeAvailable()">You can open <a ng-click="goHome()">Home</a> page </span>' +
				'<span ng-show="goHomeAvailable() && getBackAvailable()"> or <a ng-click="goBack()">Go Back</a> in browser history</span>' +
				'<span ng-show="!goHomeAvailable() && getBackAvailable()"> You can <a ng-click="goBack()">Go Back</a> in browser history</span>' +
				'</div></div></div>',
				controller: 'TipErrorPageCtrl',
				params: {
					status: null
				}
			});
		$httpProvider.interceptors.push('tipHttpRequestInterceptor');
	}
}

Run.$inject = ['tipNotification'];
function Run(tipNotification) {
	kendo.data.DataSource.prototype.options.error = function (e) {
		if (e.xhr && ([500].indexOf(e.xhr.status) > -1)) {
			var errorMessage = 'Error';
			if (angular.isDefined(e.xhr.responseText)) {
				try {
					errorMessage = JSON.parse(e.xhr.responseText);
				} catch (ex) {
					errorMessage = e.xhr.responseText;
				}
			} else {
				errorMessage = 'Catch unrecognized XHR Error';
			}
			if (angular.isDefined(errorMessage.error) && angular.isDefined(errorMessage.error.message)) { errorMessage = errorMessage.error.message; }
			if (angular.isDefined(errorMessage.message)) { errorMessage = errorMessage.message; }
			tipNotification.showToasterMessage(errorMessage, 'danger');
		}
	};
}
