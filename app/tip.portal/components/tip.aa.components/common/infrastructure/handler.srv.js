(function () {
    'use strict';

    angular.module('tip.portal.components.aa.handler', []).factory('tip.portal.components.aa.handler.errorService', errorService);

    errorService.$inject = ['tipNotification'];

    function errorService(tipNotification) {
        var callback400 = function (message) {
            return [message, 'danger'];
        };
        var callback401 = function () {
            return ['You are not authorized', 'danger'];
        };
        var callback403 = function () {
            return ['You don\'t have enough permissions. Please contact your administrator', 'danger'];
        };
        var callback404 = function () {
            return ['Not found', 'danger'];
        };
        var callback500 = function () {
            return ['Internal server error', 'danger'];
        };
        var callbackDefault = function () {
            return ['An unknown error occurred', 'danger'];
        };

        return {
            /**
             * Extract errors from response
             * @param  {XHRError} event
             * @return {any}       Errors
             */
            getErrors: function (xhr) {
                var errors;
                if (xhr.responseJSON && xhr.responseJSON[0] && xhr.responseJSON[0].Errors) {
                    errors = xhr.responseJSON[0].Errors;
                }
                if (xhr.data && xhr.data[0] && xhr.data[0].Errors) {
                    errors = xhr.data[0].Errors;
                }
                return errors;
            },
            /**
             * Proceed errors
             * @param  {XHRError} event
             * @return {Array(String)}       Array of error messages
             */
            handle: function (event) {
                // sometimes event can be an Event from Kendo UI component, so it wrapped
                event = event.xhr && event.xhr.xhr ? event.xhr : event;

                var resultMessage = []; // [ ['message', 'danger'], ['message', 'danger']... ];

                if (Object.prototype.toString.call(event).slice(8, -1) === 'String') {
                    resultMessage = [event, 'danger'];
                } else {
                    // event from DataSorces doesn't have even.xhr property and gives response code in even.status propery
                    var statusCode, xhr;
                    if (event.xhr) {
                        statusCode = event.xhr.status;
                        xhr = event.xhr;
                    } else {
                        statusCode = event.status;
                        xhr = {responseJSON: event.responseJSON};
                    }


                    switch (statusCode) {
                        case 400:
                            if (xhr.responseJSON && xhr.responseJSON.error && xhr.responseJSON.error.message) {
                                resultMessage.push(callback400(xhr.responseJSON.error.message));
                            }
                            break;
                        case 401:
                            resultMessage.push(callback401());
                            break;
                        case 403:
                            resultMessage.push(callback403());
                            break;
                        case 404:
                            resultMessage.push(callback404());
                            break;
                        case 422:
                            var errors = this.getErrors(xhr);
                            if (errors) {
                                for (var error in errors) {
                                    if (errors[error][0]) {
                                        resultMessage.push([errors[error][0], 'danger']);
                                    }
                                }
                            }
                            break;
                        case 500:
                            resultMessage.push(callback500());
                            break;
                        default:
                            resultMessage.push(callbackDefault());
                            break;
                    }

                }
                if (resultMessage.length === 0) {
                    resultMessage.push(callbackDefault());
                }
                resultMessage.forEach(function (err) {
                    tipNotification.showToasterMessage(err[0], err[1]);
                });
                return _.map(resultMessage, function (err) {
                    return err[0];
                });
            }
        };
    }
})();
