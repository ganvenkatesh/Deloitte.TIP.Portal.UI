'use strict';

angular.module('tip.portal.components.common-error-handling')
	.factory('tipHttpRequestInterceptor', ['$q', '$injector', 'CONFIG', function ($q, $injector, CONFIG) {
		return {
			responseError: function (response) {
				if (String(response.status).match(/(500)/gi) !== null) {
					var $state = $injector.get('$state');
					$state.go(CONFIG.COMMON_ERROR_HANDLING.ERROR_PAGE_STATE, {status : response.status});
				}
				return $q.reject(response);
			}

		};
	}]);
