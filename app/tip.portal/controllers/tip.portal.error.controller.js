'use strict';

angular.module('tip.portal')
	.controller('ErrorCtrl', ['$scope', '$stateParams', '$location', function ($scope, $stateParams, $location) {
	    $scope.error = {};
	    $scope.error.status = parseInt($stateParams.status);
	    switch ($scope.error.status) {
	        case 401:
	            $scope.error.title = 'Unauthorized: Authentication is required.';
	            $scope.error.description = 'You are not authenticated. More than likely this indicates that a username and password was required to access this page, and you didn’t enter the correct pair.';
	            $scope.error.contactUsLink = '';
	            break;
	        case 403:
	            $scope.error.title = 'Forbidden: Access is denied.';
	            $scope.error.description = 'You do not have permission to view this information. If you want to request access, please ';
	            $scope.error.contactUsLink = 'Contact Us.';
	            break;
	        case 404:
	            $scope.error.title = 'Not Found: Page not found.';
	            $scope.error.description = 'The system understands what you\'\re requesting, but it cannot find the specific page.  More than likely the information has been moved to another location. If you need help locating the information, please ';
	            $scope.error.contactUsLink = 'Contact Us.';
	            break;
	        case 408:
	            $scope.error.title = 'Request Time-Out.';
	            $scope.error.description = 'The system understands you\'\re request, but it is too big to deliver in a timely fashion. If you would like to report this issue, please ';
	            $scope.error.contactUsLink = 'Contact Us.';
	            break;
	        case 500:
	            $scope.error.title = 'Server Error.';
	            $scope.error.description = 'There is a configuration issue between this application and the server.  This issue is being addressed, but if you have any questions or concerns, please';
	            $scope.error.contactUsLink = 'Contact Us.';
	            break;
	        default:
	            $scope.error.title = 'Bad Request.';
	            $scope.error.description = 'There is something syntactically wrong with the request from the browser to the server. Retype the URL, paying close attention to letter case and special characters.';
	            $scope.error.contactUsLink = '';
	    }
	    $scope.contactUs = function () {
	        $location.path('/support/contact-us');
	    };
	}]);