'use strict';

function ContactUsController($scope, $element, $attrs, User, $state, $http, CONFIG, tipNotification, tipMessageBus, portalNavigation) {
    var ctrl = this;

    ctrl.types = ['png', 'jpeg', 'jpg', 'gif', 'bmp', 'docx', 'doc', 'xlsx', 'xls', 'ppt', 'pptx', 'pdf', 'mov', 'wmv', 'mp4'];
    ctrl.size = 20;
    ctrl.amount = 5;
    ctrl.files = [];

    ctrl.$onInit = function () {
        ctrl.onbehalf = {};
        ctrl.onbehalf.name = '';
        ctrl.onbehalf.flag = 'no';

        ctrl.contact = {};
        ctrl.contact.type = 'phone';
        ctrl.contact.phone = User.profile.cellPhone;

        ctrl.subject = {};

        ctrl.priority = '';

        ctrl.message = $state.params.message !== null ? $state.params.message : '';

        ctrl.uploadInProgress = false;
        ctrl.contactSupportMail = 'USDeloitteTaxSupport@deloitte.com';

        var currentModule = portalNavigation.getCurrentModule();
        if (angular.isDefined(currentModule)){
            if (currentModule.config) {
                ctrl.moduleName = currentModule.config.longName ? currentModule.config.longName : currentModule.config.name ? currentModule.config.name : console.error('Relevant module name not found');
            }

            if (!ctrl.moduleName && currentModule.title) {
                ctrl.moduleName = currentModule.title;
            }

            if (currentModule.contactSupportMail) {
                ctrl.contactSupportMail = currentModule.contactSupportMail;
            }
        } else {
            console.error('Current module not found');
        }
    };
    ctrl.getUploadedFiles = function (files) {
        ctrl.files = [];
        ctrl.testfiles = files;
        for (var i = 0; i < files.length; i++) {
            ctrl.files.push(files[i].id);
        }
    };

    ctrl.getProgress = function (inProgress) {
        ctrl.inProgress = inProgress;
    };

    ctrl.submit = function () {
        if ((ctrl.isPhone() && !$scope.contactUs.contactPhone.$valid) ||
            (ctrl.isEmail() && !$scope.contactUs.contactEmail.$valid) ||
            (ctrl.isOnbehalf() && ctrl.isNameEmpty()) ||
            ctrl.isSubjectEmpty() ||
            !$scope.contactUs.priority.$valid ||
            ctrl.isMessage() ||
            !$scope.contactUs.message.$valid ||
            ctrl.uploadInProgress === true) {
            $scope.contactUs.contactName.$setDirty();
            $scope.contactUs.contactPhone.$setDirty();
            $scope.contactUs.contactEmail.$setDirty();
            $scope.contactUs.subject.$setDirty();
            $scope.contactUs.priority.$setDirty();
            $scope.contactUs.message.$setDirty();
            // tipNotification.showToasterMessage('An error occurred while submitting your request. Please try again later.', 'danger', null, false, null, 1);
            return;
        }

        var product = 'Product/Module: ' + ctrl.moduleName;

        var data = {
            subject: 'National Tax Application Support',
            templateId: '23185608-1c9b-4ccf-bd63-a84dc38f2d9d',
            templateData: {
                submittingOnBehalfOf: ctrl.onbehalf.flag + ((ctrl.onbehalf.flag === 'yes') ? ' - ' + ctrl.onbehalf.name : ''),
                methodOfContact: ctrl.contact[ctrl.contact.type],
                typeOfSupportRequest: ctrl.subject.type + ' - ' + ctrl.subject.value,
                priority: ctrl.priority,
                moduleName: product,
                message: ctrl.message,
                submitterName: User.profile.lastName + ', ' + User.profile.firstName,
                submitterUserName: User.profile.userName,
                submitterEmail: User.profile.email,
                submitterCellPhone: User.profile.cellPhone,
                submitterWorkPhone: User.profile.workPhone
            },
            attachmentFilesIds: ctrl.files
        };
        $http.post(CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT + 'messaging/api/tip/v1/messaging/sendEmail', data)
            .then(
                function (response) {
                    // Clear form inputs after successful submit
                    ctrl.onbehalf.name = '';
                    ctrl.onbehalf.flag = 'no';
                    ctrl.contact.type = 'phone';
                    ctrl.contact.phone = User.profile.cellPhone;
                    ctrl.subject = {};
                    ctrl.priority = '';
                    ctrl.message = '';
                    ctrl.files = [];
                    $scope.$broadcast('reset-all');
                    tipMessageBus.publish({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'contact-us.clear',
                        data: {clear: true}
                    });

                    $scope.contactUs.contactName.$setPristine();
                    $scope.contactUs.contactPhone.$setPristine();
                    $scope.contactUs.contactEmail.$setPristine();
                    $scope.contactUs.subject.$setPristine();
                    $scope.contactUs.priority.$setPristine();
                    $scope.contactUs.message.$setPristine();
                    tipNotification.showToasterMessage('Your support request has been submitted.', 'success', null, true, 5000);
                },
                function (error) {
                    if (error.status !== 500) {
                        tipNotification.showToasterMessage('An error occurred while submitting your request. Please try again later.', 'danger', null, true, 3000, 1);
                    }
                });
    };

    ctrl.isOnbehalf = function () {
        return ctrl.onbehalf.flag === 'yes';
    };

    ctrl.isPhone = function () {
        if (ctrl.contact.type === 'phone') {
            // ctrl.contact.value = User.profile.cellPhone;
            return true;
        }
        return false;
    };

    ctrl.isEmail = function () {
        if (ctrl.contact.type === 'email') {
            // ctrl.contact.value = User.profile.email;
            return true;
        }
        return false;
    };

    ctrl.contactTypeChanged = function (type) {
        if (type === 'phone') {
            ctrl.contact.phone = User.profile.cellPhone;
        } else if (type === 'email') {
            ctrl.contact.email = User.profile.email;
        }
    };

    ctrl.subjectTypeChanged = function (type) {
        if (type === 'problem' && angular.isUndefined(ctrl.subject.value)) {
            ctrl.subject.value = 'Consistently';
        } else if (type === 'request' && angular.isUndefined(ctrl.subject.value)) {
            ctrl.subject.value = 'Access/Login';
        }
    };

    ctrl.isProblem = function () {
        return ctrl.subject.type === 'problem';
    };

    ctrl.isRequest = function () {
        return ctrl.subject.type === 'request';
    };

    ctrl.isNameEmpty = function () {
        return (angular.isUndefined(ctrl.onbehalf.name) || !ctrl.onbehalf.name || ctrl.onbehalf.name.length === 0);
    };

    ctrl.isSubjectEmpty = function () {
        return angular.isUndefined(ctrl.subject.type);
    };

    ctrl.isPriority = function () {
        return ctrl.priority.length === 0;
    };

    ctrl.isMessage = function () {
        return (angular.isUndefined(ctrl.message) || !ctrl.message || ctrl.message.length === 0);
    };

    ctrl.frequencyOptions = {
        dataSource: {
            data: ['Consistently', 'Occassionally', 'Unknown/Other']
        },
        value: 'Consistently'
    };

    ctrl.requestTypeOptions = {
        dataSource: {
            data: ['Access/Login', 'How-To', 'Policy', 'Other']
        },
        value: 'Access/Login'
    };
}

ContactUsController.$inject = ['$scope', '$element', '$attrs', 'User', '$state', '$http', 'CONFIG', 'tipNotification', 'tipMessageBus', 'portalNavigation'];

angular.module('tip.portal.components.contact-us')
    .component('contactUs', {
        templateUrl: 'tip.portal/components/contact-us/contact-us.tmpl.html',
        controller: ContactUsController
    });
