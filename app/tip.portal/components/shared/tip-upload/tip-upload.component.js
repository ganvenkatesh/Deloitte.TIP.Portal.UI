'use strict';
/** @ngInject */
function UploadController($scope, $element, $attrs, tipNotification, tipHelperFactory,tipMessageBus, CONFIG){
    var ctrl = this;

    var dropbox = $element[0].querySelector('#tip-dropbox');
    //var progress = $element[0].querySelector('#tip-progress');
    var browse = $element[0].querySelector('#tip-browse');


    ctrl.$onInit = function () {
        ctrl.data = {};
        ctrl.data.loaded = 0;
        ctrl.data.max = 100;
        //ctrl.files = [];
        ctrl.asyncObjects = [];
        ctrl.asyncKeys = [];
        ctrl.filesTotalSize = 0;
        ctrl.filesTotalAmount = 0;
        ctrl.uploadedFilesCount = 0;
        ctrl.uploadedFiles = [];
        ctrl.dropText = 'Drag and Drop to Upload';
        ctrl.pass = {
            type: false,
            size: false,
            amount: false
        };
        angular.forEach(ctrl.types,function (type, index, types) {
            types[index] = type.toLowerCase();
        });

        ctrl.inProgress({inProgress:false});
    };

    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'contact-us.clear',
        callback: function (envelope, data) {
            if (data.clear) {
                var mas = ctrl.asyncKeys.slice();
                angular.forEach(mas,function (key) {
                    ctrl.removeFile(key);
                });
            }
        }
    });

    ctrl.dragEnterLeave = function (evt) {
        evt.stopPropagation();
        evt.preventDefault();
        $scope.$apply(function(){
            ctrl.dropText = 'Drag and Drop to Upload';
            ctrl.dropClass = '';
        });
    };

    ctrl.dragEventOver = function(evt){
        evt.stopPropagation();
        evt.preventDefault();
        var ok = evt.dataTransfer && evt.dataTransfer.types && evt.dataTransfer.types.indexOf('Files') >= 0;
        $scope.$apply(function(){
            ctrl.dropText = ok ? 'Drag and Drop to Upload' : 'Only files are allowed!';
            ctrl.dropClass = ok ? 'over' : 'not-available';
        });
    };

    ctrl.validateFiles = function(files) {
        $scope.$apply(function(){

            for (var i = 0; i < files.length; i++) {

                if (ctrl.types.length && ctrl.types.length > 0 ) {
                    if (ctrl.types.indexOf(files[i].name.split('.').pop().toLowerCase()) !== -1){
                        ctrl.pass.type = true;
                    }
                } else {
                    ctrl.pass.type = true;
                }
                if (ctrl.size && ctrl.size > 0 ) {
                    if ((ctrl.filesTotalSize + files[i].size) <= ctrl.size*1024*1024) {
                        ctrl.pass.size = true;
                    }
                } else {
                    ctrl.pass.size = true;
                }
                if (ctrl.amount && ctrl.amount > 0 ) {
                    if (ctrl.filesTotalAmount + 1 <= ctrl.amount) {
                        ctrl.pass.amount = true;
                    }
                } else {
                    ctrl.pass.amount = true;
                }

                if (ctrl.pass.type === false) {
                    tipNotification.showToasterMessage('A non-supported file type has been uploaded.  Please upload a valid file type', 'warning', null, true, 3000, 1);
                } else if (ctrl.pass.size === false) {
                    tipNotification.showToasterMessage('You have exceeded the file size limitation.  Please upload file(s) that are less than '+ctrl.size +' MB', 'warning', null, true, 3000, 2);
                } else if (ctrl.pass.amount === false) {
                    tipNotification.showToasterMessage('Allowed amount of uploaded file\'s exceeded. Max: '+ctrl.amount, 'warning', null, true, 3000, 3);
                } else if (ctrl.pass.type === true && ctrl.pass.size === true && ctrl.pass.amount === true) {

                    var fd = new FormData();

                    var guid = tipHelperFactory.createGuid();


                    fd.append('file',files[i]);

                    var async = {
                        file : files[i],
                        formData: fd,
                        xhr: {},
                        progress: {
                            loaded: 0,
                            max: 100
                        },
                        uploaded: false

                    };
                    ctrl.asyncKeys.push(guid);
                    ctrl.asyncObjects[guid] = async;
                    //ctrl.files.push(files[i]);
                    ctrl.filesTotalSize += files[i].size;
                    ctrl.filesTotalAmount += 1;
                    ctrl.progressVisible = false;
                }
                ctrl.pass = {
                    type: false,
                    size: false,
                    amount: false
                }
            }

            var allFilesNotUploaded = false;

            for (var key in ctrl.asyncObjects) {
                if (ctrl.asyncObjects[key].uploaded === false) {
                    allFilesNotUploaded = true;
                    break;
                }
            }

            if (!allFilesNotUploaded) ctrl.inProgress({ inProgress: false });
        });
    };

    ctrl.dragEventDrop = function(evt){
        evt.stopPropagation();
        evt.preventDefault();
        ctrl.inProgress({inProgress:true});
        $scope.safeApply(function(){
            ctrl.dropText = 'Drag and Drop to Upload';
            ctrl.dropClass = '';
        });
        var files = evt.dataTransfer.files;
        if (files.length > 0) {
            ctrl.validateFiles(files);
        }
    };

    dropbox.addEventListener("dragenter", ctrl.dragEnterLeave, false);
    dropbox.addEventListener("dragleave", ctrl.dragEnterLeave, false);
    dropbox.addEventListener("dragover", ctrl.dragEventOver, false);
    dropbox.addEventListener("drop", ctrl.dragEventDrop, false);

    $scope.$on('reset-all', function(){
        var mas = ctrl.asyncKeys.slice();
        angular.forEach(mas,function (key) {
            ctrl.removeFile(key);
        });
    });


    $scope.setFiles = function(element) {
        ctrl.inProgress({inProgress:true});
        ctrl.validateFiles(element.files);
        angular.element(element).val("");
    };

    $scope.safeApply = function(fn) {
        var phase = this.$root.$$phase;
        if(phase == '$apply' || phase == '$digest') {
            if(fn && (typeof(fn) === 'function')) {
                fn();
            }
        } else {
            this.$apply(fn);
        }
    };



    ctrl.uploadFile = function() {
        ctrl.inProgress({inProgress:true});
        ctrl.uploadedFilesCount = ctrl.asyncKeys.length;
        angular.forEach(ctrl.asyncKeys,function (key) {
            if (angular.isDefined(ctrl.asyncObjects[key].xhr) && ctrl.asyncObjects[key].progress.loaded > 0) ctrl.asyncObjects[key].xhr.abort();
            var xhr = new XMLHttpRequest();
            xhr.upload.addEventListener("progress", angular.bind(null, ctrl.uploadProgress, key), false);
            xhr.addEventListener("load", angular.bind(null, ctrl.uploadComplete, key), false);
            xhr.addEventListener("error", ctrl.uploadFailed, false);
            xhr.addEventListener("abort", ctrl.uploadCanceled, false);
            xhr.open("POST", CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_FILE_MANAGEMENT + "/api/tip/v1/file/upload", true);
            xhr.withCredentials = true;
            ctrl.asyncObjects[key].xhr = xhr;
           ctrl.asyncObjects[key].xhr.send(ctrl.asyncObjects[key].formData);
        });
    };

    ctrl.removeAllFiles = function(){
        while (ctrl.filesTotalAmount > 0) {
            ctrl.removeFile(0);
        }
    }

    ctrl.removeFile = function(index){
        if (angular.isDefined(ctrl.asyncObjects[index].xhr) && ctrl.asyncObjects[index].progress.loaded > 0) ctrl.asyncObjects[index].xhr.abort();
        ctrl.filesTotalSize -= ctrl.asyncObjects[index].file.size;
        ctrl.filesTotalAmount -= 1;
        delete ctrl.asyncObjects[index];
        ctrl.asyncKeys.splice(ctrl.asyncKeys.indexOf(index),1);

        var allFilesNotUploaded = false;

        for (var key in ctrl.asyncObjects) {
            if (ctrl.asyncObjects[key].uploaded === false) {
                allFilesNotUploaded = true;
                break;
            }
        }

        if (!allFilesNotUploaded) ctrl.inProgress({ inProgress: false });
    };

    ctrl.uploadProgress = function(guid,evt) {
        $scope.safeApply(function(){
                ctrl.asyncObjects[guid].progress.loaded = evt.loaded;
                ctrl.asyncObjects[guid].progress.max = evt.total;
        });
    };

    ctrl.uploadComplete = function (guid,evt) {
        /* This event is raised when the server send back a response */
        $scope.safeApply(function(){
            ctrl.asyncObjects[guid].uploaded = true;
            ctrl.uploadedFiles.push(JSON.parse(evt.target.responseText)[0]);
            ctrl.uploadedFilesCount -= 1;
            if (ctrl.uploadedFilesCount == 0) {

                ctrl.onUpload({files:ctrl.uploadedFiles});
                ctrl.uploadedFiles = [];

                var allFilesNotUploaded = false;

                for (var key in ctrl.asyncObjects) {
                    if (ctrl.asyncObjects[key].uploaded === false) {
                        allFilesNotUploaded = true;
                        break;
                    }
                }

                if (!allFilesNotUploaded) ctrl.inProgress({ inProgress: false });
            }
        });
    };

    ctrl.uploadFailed = function (evt) {
        //alert("There was an error attempting to upload the file.");
    };

    ctrl.uploadCanceled = function (evt) {
       /* $scope.$apply(function () {
            ctrl.progressVisible = false;
        });*/
        tipNotification.showToasterMessage('The upload has been canceled by the user or the browser dropped the connection.', 'warning', null, true, 3000, 3);
        //alert("The upload has been canceled by the user or the browser dropped the connection.");
    };
}

UploadController.$inject = ['$scope', '$element', '$attrs', 'tipNotification', 'tipHelperFactory', 'tipMessageBus', 'CONFIG'];

angular.module('tip.portal.components.shared.tip-upload')
    .component('tipUpload', {
        bindings: {
          onUpload: '&',
          inProgress: '&',
          types: '<',
          size: '<',
          amount: '<'

        },
        templateUrl: 'tip.portal/components/shared/tip-upload/tip-upload.tmpl.html',
        controller: UploadController
});
