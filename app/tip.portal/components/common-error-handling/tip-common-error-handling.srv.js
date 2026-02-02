'use strict';
angular.module('tip.portal.components.common-error-handling')
    .service('tip.portal.components.common-error-handling.service', ['$sanitize', function ($sanitize) {
        var service = this;
        service.sanitizeJSON = sanitizeJSON;
        service.sanitizeHTML = sanitizeHTML;

        function sanitizeJSON(respond) {
            var respondString = JSON.stringify(respond);
            var sanitizedRespond = $sanitize(respondString);
            return $sanitize(sanitizedRespond);
        }

        function sanitizeHTML(respond) {
            return $sanitize(respond);
        }
    }]);
