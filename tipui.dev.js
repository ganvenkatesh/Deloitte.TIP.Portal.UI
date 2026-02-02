'use strict';

angular.module('tipui', [
  'tipui.core'
]);

'use strict';

angular.module('tipui.common', ['kendo.directives', 'ui.bootstrap', 'tipui.core.config'])
  .run(['$rootScope', '$interval', '$anchorScroll', function ($rootScope, $interval, $anchorScroll) {
    var interval = null;

    if (angular.isDefined(interval)) {
      $interval.cancel(interval);
    }
    $rootScope.$on('$locationChangeSuccess', function () {
      $anchorScroll();
    });

    $rootScope.$on('$stateChangeStart', function (event, toState, toParams, fromState, fromParams) {
      // Do not destroy kendo components in state changed to show modal (provider 'tipModalState')
      if (toParams.viewModal || fromParams.viewModal) {

      }
    });
  }])
  .factory('commonConfig', ['tipuiConfig', function (tipuiConfig) {
    var findAndFormatDeclaredGUIDFilters = function (filters) { // Recursive function to find all filters in deep object
      addGUIDFlag(hasOwnProperty(filters, 'field'));
      _.forEach(hasOwnProperty(filters, 'filters'), function (filter) {
        findAndFormatDeclaredGUIDFilters(filter.filters);
      });
    };

    var addGUIDFlag = function (filters) {
      if (filters) {
        var isGuid = new RegExp('^([0-9A-Fa-f]{8}[-][0-9A-Fa-f]{4}[-][0-9A-Fa-f]{4}[-][0-9A-Fa-f]{4}[-][0-9A-Fa-f]{12})$');
        var index = filters.length;
        while (index--) {
          _.forEach(tipuiConfig.odataGUIDFilterProperties, function (property) {
            if (angular.isDefined(filters[index]) && filters[index].field === property) {
              if (!isGuid.test(filters[index].value)) {
                if (filters[index].value !== null) {
                  (filters[index].operator !== 'eq' && filters[index].operator !== 'neq') ? filters[index].operator = 'eq' : ''; // GUID property filter accept only eq/neq operator, otherwise 400 error.
                  filters[index].value = '00000000-0000-0000-0000-000000000000GUID'; // If user trying to filter GUID property by not valid GUID, send empty GUID to BackEnd, otherwise 400 error unavoidable.
                }
              } else {
                (filters[index].operator !== 'eq' && filters[index].operator !== 'neq') ? filters[index].operator = 'eq' : '';
                filters[index].value = filters[index].value + 'GUID'; // adding flag for property value
              }
            }
          });
        }
      }
    };

    var hasOwnProperty = function (obj, prop) {
      if (typeof obj === 'object' && obj !== null) {
        if (obj.length) {
          for (var i = 0; i < obj.length; i++) {
            if (obj[i].hasOwnProperty(prop)) {
              return obj;
            }
          }
        }
      }
      return false;
    };

    return {
      fixODataV4FilterParameterMap: function (data, type) {
        // Start. Related to BUG 174767.
        // To avoid 400 error when filtering GUID property with different type values
        // Fix applied on FrontEnd side as workaround. Because there was made decision to prevent possible breaking changes on BE side of changing main parser.
        // In order to format GUID type only for needed properties set them in TipUi config. e.g. tipuiConfigProvider.setGUIDpropertyNamesForOdata4filter(['moduleId', 'tipModuleId', 'id']);
        if (tipuiConfig.odataGUIDFilterProperties && data.filter) { // if GUID filter properties declared in tipuiConfig, format these to prevent 400 error.
          var filters = data.filter.filters;
          if (filters.length) {
            findAndFormatDeclaredGUIDFilters(filters);
          }
          var result = kendo.data.transports['odata-v4'].parameterMap(data, type);
          if (angular.isDefined(result) && result.$filter) {
            result.$filter = result.$filter.replace(/('[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}GUID')/ig, function (x) {
              return x.substring(1, x.length - 5); // removing GUID flag before sending request
            });
          }

          if (type === 'destroy') {
            // send the destroyed data items as the "models" service parameter encoded in JSON
            return data.Id;
          }

          return result;
          // End. Related to BUG 174767.
        } else {
          // This is needed for Kendo grid's filters when using OData v4.
          // Call the default OData V4 parameterMap.
          var result = kendo.data.transports['odata-v4'].parameterMap(data, type);
          if (angular.isDefined(result) && result.$filter) {
            // Remove the single quotation marks around the GUID (OData v4).
            result.$filter = result.$filter.replace(/('[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}')/ig, function (x) {
              return x.substring(1, x.length - 1);
            });
          }
          if (type === 'destroy') {
            // send the destroyed data items as the "models" service parameter encoded in JSON
            return data.Id;
          }
          return result;
        }
      },

      comboFilter: function (list) {
        var dataSource = [];
        list.forEach(function (item) {
          dataSource.push({label: item, value: item});
        });
        return {
          extra: false,
          operators: {
            string: {
              eq: 'Is equal to',
              neq: 'Is not equal to'
            }
          },
          ui: function (element) {
            element.kendoDropDownList({
              dataTextField: 'label',
              dataValueField: 'value',
              dataSource: dataSource,
              optionLabel: '--Select Value--'
            });
          }
        };
      },

      addFilter: function (dataSource, newFilter, active) {
        active = active || false;
        var currFilterObj = dataSource.filter();

        /*
                         get current set of filters, which is supposed to be array
                         */
        var currentFilters = currFilterObj ? currFilterObj.filters : [];
        /*
                         iterate over current filters array. if a filter for 'filterField' is already
                         defined, remove it from the array
                         once an entry is removed, we stop looking at the rest of the array.
                         */
        if (currentFilters && currentFilters.length > 0) {
          for (var i = 0; i < currentFilters.length; i++) {
            if (currentFilters[i].field === newFilter.field) {
              currentFilters.splice(i, 1);
              break;
            }
          }
        }
        if (active) {
          currentFilters = currentFilters.filter(function (el) {
            return el.field !== newFilter.field;
          });
          currentFilters.push(newFilter);
        }
        /*
                         the currentFilters array is applied back to the Grid, using 'and' logic.
                         */
        return {logic: 'and', filters: currentFilters};
      }
    };
  }]);

'use strict';

/**
 * @module tipui.core
 * @description Module for storing core tipui components
 * @member tipui
 * @namespace tipui.core
 */

angular.module('tipui.core', [
  'tipui.core.config',
  'tipui.core.utility',
  'tipui.core.ui-messaging',
  'tipui.core.currency-filter',
  'tipui.core.templates',
  'tipui.core.version',
  'tipui.core.loader',
  'tipui.core.dirty-check',
  'tipui.core.quick-links',
  'tipui.core.grid',
  // old components which still need folder structure and name spacing refactoring
  'tipui.common'
]);

'use strict';

/**
 * @class tipConfirmationCtrl
 * @classdesc Confirmation modal Controller
 * @memberof angular_module.tipui
 * @namespace tipui.common
 */
angular.module('tipui.common')
  .controller('tipConfirmationCtrl', ['$scope', '$rootScope', '$uibModalInstance', 'options', function ($scope, $rootScope, $uibModalInstance, options) {
    $scope.title = options.title;
    $scope.messages = options.messages;
    $scope.actions = options.actions;
    $scope.modalBodyClass = options.modalBodyClass;
    $scope.modalFooterClass = options.modalFooterClass;
    $scope.dialogInstance = $uibModalInstance;

    $scope.$on('modal.closing', function () {
      $rootScope.$broadcast('confirmation.closing', { title: options.title });
    });
  }]);

'use strict';

/**
 * @class ErrorModalCtrl
 * @classdesc Error modal Controller
 * @memberof angular_module.tipui
 * @namespace tipui.common
 */
angular.module('tipui.common')
  .controller('ErrorModalCtrl', function ($scope, $uibModalInstance, errors) {
    $scope.errorsObj = errors;

    $scope.selected = {};

    /**
		 * @function isMulti
		 * @description checks if there is one or more errors
		 * @member ErrorModalCtrl
		 * @returns {boolean}
		 */
    $scope.isMulti = function () {
      return ($scope.errorsObj.errors.length > 1);
    };

    $scope.close = function () {
      $uibModalInstance.dismiss('cancel');
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipCheckbox', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-checkbox.html',
      scope: {
        checkboxClass: '@?',
        labelClass: '@?',
        name: '@',
        title: '@?',
        model: '=?',
        trueValue: '=?',
        falseValue: '=?',
        checkboxClick: '&?',
        disabled: '=?ngDisabled'
      },
      controller: function ($scope) {
        if (angular.isUndefined($scope.model)) {
          $scope.model = false;
        }
        if (angular.isUndefined($scope.trueValue)) {
          $scope.trueValue = true;
        }
        if (angular.isUndefined($scope.falseValue)) {
          $scope.falseValue = false;
        }
        if (angular.isUndefined($scope.checkboxClick)) {
          $scope.checkboxClick = function () {
            if (!$scope.disabled) {
              $scope.model = !$scope.model;
            }
          };
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipCompileHtml', ['$compile', function ($compile) {
    return function (scope, element, attrs) {
      var ensureCompileRunsOnce = scope.$watch(
        function (scope) {
          return scope.$eval(attrs.tipCompileHtml);
        },
        function (value) {
          element.html(value);
          $compile(element.contents())(scope);
          ensureCompileRunsOnce();
        }
      );
    };
  }]);

'use strict';

angular.module('tipui.common')
  .directive('tipDraggableModal', function ($document) {
    return {
      restrict: 'EA',
      link: function (scope, element) {
        var startX = 0,
          startY = 0,
          x = 0,
          y = 0;
        element = angular.element(document.getElementsByClassName('modal-dialog'));
        var header = angular.element(document.getElementsByClassName('modal-header'));
        header.css({
          cursor: 'move'
        });

        function clickedWithinHeader (event) {
          var target = event.currentTarget;
          var hotspot = null;
          var hotspots = target.getElementsByClassName('modal-header');
          if (hotspots.length > 0) {
            hotspot = hotspots.item(0);
          }
          if (hotspot !== null) {
            var eY = event.clientY;
            var tOT = target.offsetTop;
            var y = eY - tOT;
            var hH = hotspot.offsetHeight;
            // since the header occupies the full width across the top
            // no need to check X.  Note that this assumes the header
            // is on the top, which should be a safe assumption
            var within = (y <= hH);
            return within;
          } else {
            return true;
          }
        }

        element.on('mousedown', function (event) {
          if (!clickedWithinHeader(event)) {
            return;
          }
          // Prevent default dragging of selected content
          event.preventDefault();
          startX = event.screenX - x;
          startY = event.screenY - y;
          $document.on('mousemove', mousemove);
          $document.on('mouseup', mouseup);
        });

        function mousemove (event) {
          y = event.screenY - startY;
          x = event.screenX - startX;
          element.css({
            top: y + 'px',
            left: x + 'px'
          });
        }

        function mouseup () {
          $document.unbind('mousemove', mousemove);
          $document.unbind('mouseup', mouseup);
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipIsolateScrolling', function () {
    return {
      restrict: 'A',
      link: function (scope, element) {
        element.bind('DOMMouseScroll mousewheel wheel', function (e) {
          if (e.originalEvent.deltaY > 0 && this.clientHeight + this.scrollTop === this.scrollHeight) {
            this.scrollTop = this.scrollHeight - this.clientHeight;
            e.stopPropagation();
            e.preventDefault();
            return false;
          } else if (e.originalEvent.deltaY < 0 && this.scrollTop <= 0) {
            this.scrollTop = 0;
            e.stopPropagation();
            e.preventDefault();
            return false;
          }
        });
        element.bind('mousewheel', function (e) {
          if (e.originalEvent.deltaY > 0 && this.clientHeight + this.scrollTop >= this.scrollHeight) {
            this.scrollTop = this.scrollHeight - this.clientHeight;
            e.stopPropagation();
            e.preventDefault();
            return false;
          } else if (e.originalEvent.deltaY < 0 && this.scrollTop <= 0) {
            this.scrollTop = 0;
            e.stopPropagation();
            e.preventDefault();
            return false;
          }

          return true;
        });
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipKeyBind', ['tipuiConfig', function (tipuiConfig) {
    return {
      restrict: 'A',
      controller: function ($scope) {
        var KEY_CODES = tipuiConfig.keyCodes;
        $scope.map = function map (obj) {
          var mapped = {};
          for (var key in obj) {
            var action = obj[key];
            if (KEY_CODES.hasOwnProperty(key)) {
              mapped[KEY_CODES[key]] = action;
            }
          }
          return mapped;
        };
      },
      link: function (scope, element, attrs) {
        var bindings = scope.map(scope.$eval(attrs.tipKeyBind));
        element.bind('keydown', function (event) {
          if (bindings.hasOwnProperty(event.which)) {
            var callback = bindings[event.which];
            scope.$apply(function () {
              scope.$eval(callback);
            });
          }
        });
      }
    };
  }]);

'use strict';

angular.module('tipui.common')
  .directive('tipLabelValue', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-label-value.html',
      replace: true,
      scope: {
        label: '@',
        value: '@'
      },
      controller: function ($scope) {
        $scope.error = null;
        if (angular.isUndefined($scope.label) || angular.isUndefined($scope.value)) {
          $scope.error = 'Not all mandatory arguments were set';
          return false;
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipRadioGroup', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-radio-group.html',
      scope: {
        radioboxClass: '@?',
        labelClass: '@?',
        name: '@',
        title: '@?',
        value: '=?',
        model: '=?',
        radioboxClick: '&?',
        labelFirst: '@',
        repeatItems: '=?',
        isRequired: '=',
        isReadonly: '=?'
      },
      controller: function ($scope) {
        if (angular.isUndefined($scope.model)) {
          return false;
        }
        if (angular.isUndefined($scope.repeatItems) && (angular.isDefined($scope.value) || angular.isDefined($scope.title))) {
          $scope.repeatItems = [{
            value: $scope.value,
            label: $scope.title
          }];
        }
        if (angular.isUndefined($scope.labelFirst)) {
          $scope.labelFirst = true;
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipRadioRow', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-radio-row.html',
      replace: true,
      scope: {
        formObject: '=',
        options: '=',
        model: '='
      },
      controller: function ($scope) {
        if (angular.isUndefined($scope.formObject) || angular.isUndefined($scope.options) || angular.isUndefined($scope.model)) {
          return false;
        }
        $scope.labelClass = $scope.options.isRequired ? 'required' : '';
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipSelectRow', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-select-row.html',
      replace: true,
      scope: {
        formObject: '=',
        options: '=',
        model: '='
      },
      controller: function ($scope) {
        if (!$scope.formObject || !$scope.options) {
          return false;
        }
        if ($scope.options.isRequired) {
          $scope.labelClass = 'required';
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipTextRow', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-text-row.html',
      replace: true,
      scope: {
        formObject: '=',
        options: '=',
        model: '='
      },
      controller: function ($scope) {
        if (!$scope.formObject || !$scope.options) {
          return false;
        }
        if ($scope.options.isRequired) {
          $scope.labelClass = 'required';
        }
        if (angular.isUndefined($scope.options.type)) {
          $scope.options.type = 'text';
        }
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipToasterMsg', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/common/templates/tip-toaster-msg.html',
      replace: true,
      scope: {},
      controller: function ($scope, $timeout, tipNotification) {
        $scope.toasterMessages = [];
        $scope.$watchCollection(function () {
          return tipNotification.toasterEvents;
        }, function (messages) {
          if (!messages || !messages.length) {

          } else {
            messages.forEach(function (message) {
              if (message.close) {
                $scope.closeMessage(message);
                return;
              }

              if (angular.isUndefined(message.messageId) || message.messageId === null || $scope.toasterMessages.filter(function (item) {
                return item.messageId === message.messageId;
              }).length === 0) {
                $scope.toasterMessages.push(message);
              }

              /**
							 * Do not hide 'danger' popups, they should be closed manually
							 */
              if (message.autoDismiss) {
                $timeout(function () {
                  $scope.toasterMessages = $scope.toasterMessages.filter(function (tMess) {
                    return tMess.messageId !== message.messageId;
                  });
                }, message.timeout);
              }
            });

            tipNotification.toasterEvents = [];
          }
        });

        $scope.closeMessage = function (message) {
          $scope.toasterMessages = $scope.toasterMessages.filter(function (tMess) {
            return tMess.messageId !== message.messageId;
          });
          if (angular.isDefined(message.messageCallBack) && angular.isFunction(message.messageCallBack)) {
            message.messageCallBack();
          }
        };
      }
    };
  });

'use strict';

angular.module('tipui.common')
  .directive('tipValidation', ['$compile', function ($compile) {
    return {
      restrict: 'A',
      require: 'ngModel',
      scope: {
        type: '@tipValidation'
      },
      link: function (scope, element, attrs, ngModel) {
        var emailValidator = {
            RegExp: /^\s*[\w\-\+_]+(\.[\w\-\+_]+)*\@[\w\-\+_]+\.[\w\-\+_]+(\.[\w\-\+_]+)*\s*$/,
            validationMsg: 'The value you entered is not a valid email address.'
          },
          ssnValidator = {
            RegExp: /^(?!000)(?!666)(?!9)\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}$/,
            validationMsg: 'The value you entered is not a valid social security number.'
          },
          currencyValidator = {
            RegExp: /^\s*(\+|-)?((\d+(\.\d+)?)|(\.\d+))\s*$/,
            validationMsg: 'The value you entered is not a valid number'
          },
          phoneValidator = {
            RegExp: /^\D?(\d{3})\D?\D?(\d{3})\D?(\d{4})$/,
            validationMsg: 'The value you entered is not a valid phone number.'
          },
          zipValidator = {
            RegExp: /^\d{5}(?:[-\s]\d{4})?$/,
            validationMsg: 'The value you entered is not a valid zip code.'
          };

        if (scope.type.toLowerCase() === 'ssn') {
          addExtraFieldsToSSN();
          ssnInputDigitsAddListener();
        }

        if (scope.type.toLowerCase() === 'number') {
          addConstrainToInput();
        }

        function ssnInputDigitsAddListener () {
          element.on('keyup', function () {
            if (isNaN(element.val()) || element.val().length > 9) {
              element.val(element.val().substr(0, element.val().length - 1));
            }
          });
        }

        function addExtraFieldsToSSN () {
          var input = angular.element('<input id="showenSSN" tip-mask = "999-99-9999" class="' + attrs.class + '" style="' + attrs.style + '" ng-model="_ssn_"/>');
          element.parent().append(input);
          element.parent().parent().append('<div class="checkbox" style="width:120px;"><label><input id="isVisible" type="checkbox"><span></span><span id="labelText">Show SSN</span></label></div>');
          $compile(input)(scope);

          var showSSN = $('#isVisible');
          var showenSSN = $('#showenSSN');
          showenSSN.on('blur', function () {
            ngModel.$setViewValue(showenSSN.val().toString().replace(/\D/g, ''));
            ngModel.$render();
            validate(ssnValidator);
          });
          element.attr('type', 'password');
          showenSSN.hide();

          showSSN.on('change', function () {
            if (!this.checked) {
              element.attr('type', 'password');
              element.show();
              showenSSN.hide();
              $('#labelText').text('Show SSN');
              if (showenSSN.val() !== '') {
                ngModel.$setViewValue(showenSSN.val().toString().replace(/\D/g, ''));
                ngModel.$render();
              }
            } else {
              element.removeAttr('type', 'password');
              element.hide();
              showenSSN.val(makeMask(element.val()));
              $('#labelText').text('Hide SSN');
              showenSSN.show();
            }
          });
        }

        function addConstrainToInput () {
          element.on('keyup', function (e) {
            if (isNaN(e.key) && e.key !== '.' && e.key !== ',') {
              element.val(element.val().substr(0, element.val().length - 1));
            }
            if (element.val().split(',').length === 3) {
              element.val(element.val().substr(0, element.val().length - 1));
            }
            if (element.val().split('.').length === 3) {
              element.val(element.val().substr(0, element.val().length - 1));
            }
          });

          element.on('blur', function () {
            if (element.val().indexOf(',')) {
              element.val(element.val().split(',').join(''));
            }
          });
        }

        function makeMask (value) {
          return value.substr(0, 3) + '-' + value.substr(3, 2) + '-' + value.substr(5);
        }

        element.bind('blur', function () {
          switch (scope.type.toLowerCase()) {
            case 'email':
              validate(emailValidator);
              break;
            case 'ssn':
              validate(ssnValidator);
              break;
            case 'currency':
              validate(currencyValidator);
              break;
            case 'phone':
              validate(phoneValidator);
              break;
            case 'zip':
              validate(zipValidator);
              break;
            case 'number':
              break;
            default: console.log('tip-validation type = \'' + scope.type + '\' not exist.');
          }
        });

        function validate (validator) {
          if (element.val()) {
            if (validator.RegExp.test(element.val())) {
              element.parent().removeClass('has-error');
              element.parent().find('.validation-msg').remove();
            } else {
              element.parent().addClass('has-error');
              if (element.parent().find('.validation-msg').length === 0) {
                element.parent().append('<span class ="validation-msg">' + validator.validationMsg + '</span>');
              }
            }
          } else {
            element.parent().removeClass('has-error');
            element.parent().find('.validation-msg').remove();
          }
        }
      }
    };
  }]);

'use strict';

angular.module('tipui.common')
  .provider('tipModalState', function ($stateProvider) {
    var provider = this;
    this.$get = function () {
      return provider;
    };
    this.state = function (stateName, options) {
      var modalInstance;
      $stateProvider.state(stateName, {
        url: options.url,
        params: angular.merge({}, {
          viewModal: true
        }, options.params),
        onEnter: function ($uibModal, $state, $stateParams) {
          $state.params = $stateParams;
          $stateParams.viewModal = true;
          modalInstance = $uibModal.open(options);
          modalInstance.result['finally'](function () {
            modalInstance = null;
            if ($state.$current.name === stateName) {
              $state.go('^');
            }
          });
        },
        onExit: function () {
          if (modalInstance) {
            modalInstance.close();
          }
        }
      });
    };
  });

'use strict';
(function () {
  $.fn.dragging = function (opt) {
    opt = $.extend({
      handle: '',
      cursor: 'move'
    }, opt);
    var $el = opt.handle === '' ? this : this.find(opt.handle);
    // if (opt.handle === '') {
    //   var $el = this;
    // } else {
    //   var $el = this.find(opt.handle);
    // }

    return $el.css('cursor', opt.cursor).on('mousedown', function (e) {
      if (e.target.localName === 'input' || e.target.localName === 'select') {
        return;
      }
      var $drag;
      if (opt.handle === '') {
        $drag = $(this).addClass('draggable');
      } else {
        $drag = $(this).addClass('active-handle').parent().addClass('draggable');
      }
      var z_idx = $drag.css('z-index'),
        drg_h = $drag.outerHeight(),
        drg_w = $drag.outerWidth(),
        pos_y = $drag.offset().top + drg_h - e.pageY,
        pos_x = $drag.offset().left + drg_w - e.pageX;

      $drag.css('z-index', 1000).parents().on('mousemove', function (e) {
        var newOffset = {};
        if (opt.dragAxis) {
          if (opt.dragAxis.indexOf('x') > -1) {
            newOffset.left = e.pageX + pos_x - drg_w;
          }
          if (opt.dragAxis.indexOf('y') > -1) {
            newOffset.top = e.pageY + pos_y - drg_h;
          }
        } else {
          newOffset.left = e.pageX + pos_x - drg_w;
          newOffset.top = e.pageY + pos_y - drg_h;
        }
        $('.draggable').offset(newOffset).on('mouseup', function () {
          $(this).removeClass('draggable').css('z-index', z_idx);
        });
      });
      e.preventDefault();
    }).on('mouseup', function () {
      // hack
      var el = $(this);
      if (el[0].offsetTop < 30) {
        el.css('top', 30);
      }
      if (el[0].offsetTop + el[0].offsetHeight > el[0].offsetParent.offsetHeight) {
        el.css('top', el[0].offsetParent.offsetHeight - el[0].offsetHeight);
      }
      // end of hack

      if (opt.handle === '') {
        $(this).removeClass('draggable');
      } else {
        $(this).removeClass('active-handle').parent().removeClass('draggable');
      }
    });
  };
})();

'use strict';

angular.module('tipui.common')
  .value('tipMaskConfig', {
    maskDefinitions: {
      '9': /\d/,
      'A': /[a-zA-Z]/,
      '*': /[a-zA-Z0-9]/
    },
    clearOnBlur: true,
    clearOnBlurPlaceholder: false,
    escChar: '\\',
    eventsToHandle: ['input', 'keyup', 'click', 'focus'],
    addDefaultPlaceholder: true,
    allowInvalidValue: false
  })
  .provider('tipMask.Config', function () {
    var options = {};

    this.maskDefinitions = function (maskDefinitions) {
      options.maskDefinitions = maskDefinitions;
      return options.maskDefinitions;
    };
    this.clearOnBlur = function (clearOnBlur) {
      options.clearOnBlur = clearOnBlur;
      return options.clearOnBlur;
    };
    this.clearOnBlurPlaceholder = function (clearOnBlurPlaceholder) {
      options.clearOnBlurPlaceholder = clearOnBlurPlaceholder;
      return options.clearOnBlurPlaceholder;
    };
    this.eventsToHandle = function (eventsToHandle) {
      options.eventsToHandle = eventsToHandle;
      return options.eventsToHandle;
    };
    this.addDefaultPlaceholder = function (addDefaultPlaceholder) {
      options.addDefaultPlaceholder = addDefaultPlaceholder;
      return options.addDefaultPlaceholder;
    };
    this.allowInvalidValue = function (allowInvalidValue) {
      options.allowInvalidValue = allowInvalidValue;
      return options.allowInvalidValue;
    };
    this.$get = ['tipMaskConfig', function (tipMaskConfig) {
      var tempOptions = tipMaskConfig;
      for (var prop in options) {
        if (angular.isObject(options[prop]) && !angular.isArray(options[prop])) {
          angular.extend(tempOptions[prop], options[prop]);
        } else {
          tempOptions[prop] = options[prop];
        }
      }

      return tempOptions;
    }];
  })
  .directive('tipMask', ['tipMask.Config', function (maskConfig) {
    function isFocused (elem) {
      return elem === document.activeElement && (!document.hasFocus || document.hasFocus()) && !!(elem.type || elem.href || ~elem.tabIndex);
    }

    return {
      priority: 100,
      require: 'ngModel',
      restrict: 'A',
      compile: function tipMaskCompilingFunction () {
        var options = angular.copy(maskConfig);

        return function tipMaskLinkingFunction (scope, iElement, iAttrs, controller) {
          var maskProcessed = false, eventsBound = false,
            maskCaretMap, maskPatterns, maskPlaceholder, maskComponents,
            // Minimum required length of the value to be considered valid
            minRequiredLength,
            value, valueMasked, isValid,
            // Vars for initializing/uninitializing
            originalPlaceholder = iAttrs.placeholder,
            originalMaxlength = iAttrs.maxlength,
            // Vars used exclusively in eventHandler()
            oldValue, oldValueUnmasked, oldCaretPosition, oldSelectionLength,
            // Used for communicating if a backspace operation should be allowed between
            // keydownHandler and eventHandler
            preventBackspace;

          var originalIsEmpty = controller.$isEmpty;
          controller.$isEmpty = function (value) {
            if (maskProcessed) {
              return originalIsEmpty(unmaskValue(value || ''));
            } else {
              return originalIsEmpty(value);
            }
          };

          function initialize (maskAttr) {
            if (!angular.isDefined(maskAttr)) {
              return uninitialize();
            }
            processRawMask(maskAttr);
            if (!maskProcessed) {
              return uninitialize();
            }
            initializeElement();
            bindEventListeners();
            return true;
          }

          function initPlaceholder (placeholderAttr) {
            if (!placeholderAttr) {
              return;
            }

            maskPlaceholder = placeholderAttr;

            // If the mask is processed, then we need to update the value
            // but don't set the value if there is nothing entered into the element
            // and there is a placeholder attribute on the element because that
            // will only set the value as the blank maskPlaceholder
            // and override the placeholder on the element
            if (maskProcessed && !(iElement.val().length === 0 && angular.isDefined(iAttrs.placeholder))) {
              iElement.val(maskValue(unmaskValue(iElement.val())));
            }
          }

          function initPlaceholderChar () {
            return initialize(iAttrs.tipMask);
          }

          var modelViewValue = false;
          iAttrs.$observe('modelViewValue', function (val) {
            if (val === 'true') {
              modelViewValue = true;
            }
          });
          var linkOptions = {};

          iAttrs.$observe('allowInvalidValue', function (val) {
            linkOptions.allowInvalidValue = val === '' ? true : !!val;
            formatter(controller.$modelValue);
          });

          function formatter (fromModelValue) {
            if (!maskProcessed) {
              return fromModelValue;
            }
            value = unmaskValue(fromModelValue || '');
            isValid = validateValue(value);
            controller.$setValidity('mask', isValid);

            if (!value.length) { return undefined; }
            if (isValid || linkOptions.allowInvalidValue) {
              return maskValue(value);
            } else {
              return undefined;
            }
          }

          function parser (fromViewValue) {
            if (!maskProcessed) {
              return fromViewValue;
            }
            value = unmaskValue(fromViewValue || '');
            isValid = validateValue(value);
            // We have to set viewValue manually as the reformatting of the input
            // value performed by eventHandler() doesn't happen until after
            // this parser is called, which causes what the user sees in the input
            // to be out-of-sync with what the controller's $viewValue is set to.
            controller.$viewValue = value.length ? maskValue(value) : '';
            controller.$setValidity('mask', isValid);

            if (isValid || linkOptions.allowInvalidValue) {
              return modelViewValue ? controller.$viewValue : value;
            }
          }

          if (iAttrs.uiOptions) {
            var uiOptions = scope.$eval(iAttrs.uiOptions);
            var uiOptionsArray = [];
            uiOptionsArray.push(uiOptions);
            linkOptions = uiOptionsArray;
            if (angular.isObject(linkOptions[0])) {
              // we can't use angular.copy nor angular.extend, they lack the power to do a deep merge
              linkOptions = (function (original, current) {
                for (var i in original) {
                  if (Object.prototype.hasOwnProperty.call(original, i)) {
                    if (current[i] === undefined) {
                      current[i] = angular.copy(original[i]);
                    } else {
                      if (angular.isObject(current[i]) && !angular.isArray(current[i])) {
                        current[i] = angular.extend({}, original[i], current[i]);
                      }
                    }
                  }
                }
                return current;
              })(options, linkOptions[0]);
            } else {
              linkOptions = options; // gotta be a better way to do this..
            }
          } else {
            linkOptions = options;
          }

          iAttrs.$observe('tipMask', initialize);
          if (angular.isDefined(iAttrs.tipMaskPlaceholder)) {
            iAttrs.$observe('tipMaskPlaceholder', initPlaceholder);
          } else {
            iAttrs.$observe('placeholder', initPlaceholder);
          }
          if (angular.isDefined(iAttrs.tipMaskPlaceholderChar)) {
            iAttrs.$observe('tipMaskPlaceholderChar', initPlaceholderChar);
          }

          controller.$formatters.unshift(formatter);
          controller.$parsers.unshift(parser);

          function uninitialize () {
            maskProcessed = false;
            unbindEventListeners();

            if (angular.isDefined(originalPlaceholder)) {
              iElement.attr('placeholder', originalPlaceholder);
            } else {
              iElement.removeAttr('placeholder');
            }

            if (angular.isDefined(originalMaxlength)) {
              iElement.attr('maxlength', originalMaxlength);
            } else {
              iElement.removeAttr('maxlength');
            }

            iElement.val(controller.$modelValue);
            controller.$viewValue = controller.$modelValue;
            return false;
          }

          function initializeElement () {
            value = oldValueUnmasked = unmaskValue(controller.$modelValue || '');
            valueMasked = oldValue = maskValue(value);
            isValid = validateValue(value);
            if (iAttrs.maxlength) { // Double maxlength to allow pasting new val at end of mask
              iElement.attr('maxlength', maskCaretMap[maskCaretMap.length - 1] * 2);
            }
            if (!originalPlaceholder && linkOptions.addDefaultPlaceholder) {
              iElement.attr('placeholder', maskPlaceholder);
            }
            var viewValue = controller.$modelValue;
            var idx = controller.$formatters.length;
            while (idx--) {
              viewValue = controller.$formatters[idx](viewValue);
            }
            controller.$viewValue = viewValue || '';
            controller.$render();
            // Not using $setViewValue so we don't clobber the model value and dirty the form
            // without any kind of user interaction.
          }

          function bindEventListeners () {
            if (eventsBound) {
              return;
            }
            iElement.bind('blur', blurHandler);
            iElement.bind('mousedown mouseup', mouseDownUpHandler);
            iElement.bind('keydown', keydownHandler);
            iElement.bind(linkOptions.eventsToHandle.join(' '), eventHandler);
            eventsBound = true;
          }

          function unbindEventListeners () {
            if (!eventsBound) {
              return;
            }
            iElement.unbind('blur', blurHandler);
            iElement.unbind('mousedown', mouseDownUpHandler);
            iElement.unbind('mouseup', mouseDownUpHandler);
            iElement.unbind('keydown', keydownHandler);
            iElement.unbind('input', eventHandler);
            iElement.unbind('keyup', eventHandler);
            iElement.unbind('click', eventHandler);
            iElement.unbind('focus', eventHandler);
            eventsBound = false;
          }

          function validateValue (value) {
            // Zero-length value validity is ngRequired's determination
            return value.length ? value.length >= minRequiredLength : true;
          }

          function unmaskValue (value) {
            var valueUnmasked = '',
              input = iElement[0],
              maskPatternsCopy = maskPatterns.slice(),
              selectionStart = oldCaretPosition,
              selectionEnd = selectionStart + getSelectionLength(input),
              valueOffset, valueDelta, tempValue = '';
            // Preprocess by stripping mask components from value
            value = value.toString();
            valueOffset = 0;
            valueDelta = value.length - maskPlaceholder.length;
            angular.forEach(maskComponents, function (component) {
              var position = component.position;
              // Only try and replace the component if the component position is not within the selected range
              // If component was in selected range then it was removed with the user input so no need to try and remove that component
              if (!(position >= selectionStart && position < selectionEnd)) {
                if (position >= selectionStart) {
                  position += valueDelta;
                }
                if (value.substring(position, position + component.value.length) === component.value) {
                  tempValue += value.slice(valueOffset, position);// + value.slice(position + component.value.length);
                  valueOffset = position + component.value.length;
                }
              }
            });
            value = tempValue + value.slice(valueOffset);
            angular.forEach(value.split(''), function (chr) {
              if (maskPatternsCopy.length && maskPatternsCopy[0].test(chr)) {
                valueUnmasked += chr;
                maskPatternsCopy.shift();
              }
            });

            return valueUnmasked;
          }

          function maskValue (unmaskedValue) {
            var valueMasked = '',
              maskCaretMapCopy = maskCaretMap.slice();

            angular.forEach(maskPlaceholder.split(''), function (chr, i) {
              if (unmaskedValue.length && i === maskCaretMapCopy[0]) {
                valueMasked += unmaskedValue.charAt(0) || '_';
                unmaskedValue = unmaskedValue.substr(1);
                maskCaretMapCopy.shift();
              } else {
                valueMasked += chr;
              }
            });
            return valueMasked;
          }

          function getPlaceholderChar (i) {
            var placeholder = angular.isDefined(iAttrs.tipMaskPlaceholder) ? iAttrs.tipMaskPlaceholder : iAttrs.placeholder,
              defaultPlaceholderChar;

            if (angular.isDefined(placeholder) && placeholder[i]) {
              return placeholder[i];
            } else {
              defaultPlaceholderChar = angular.isDefined(iAttrs.tipMaskPlaceholderChar) && iAttrs.tipMaskPlaceholderChar ? iAttrs.tipMaskPlaceholderChar : '_';
              return (defaultPlaceholderChar.toLowerCase() === 'space') ? ' ' : defaultPlaceholderChar[0];
            }
          }

          // Generate array of mask components that will be stripped from a masked value
          // before processing to prevent mask components from being added to the unmasked value.
          // E.g., a mask pattern of '+7 9999' won't have the 7 bleed into the unmasked value.
          function getMaskComponents () {
            var maskPlaceholderChars = maskPlaceholder.split(''),
              maskPlaceholderCopy, components;

            // maskCaretMap can have bad values if the input has the ui-mask attribute implemented as an obversable property, e.g. the demo page
            if (maskCaretMap && !isNaN(maskCaretMap[0])) {
              // Instead of trying to manipulate the RegEx based on the placeholder characters
              // we can simply replace the placeholder characters based on the already built
              // maskCaretMap to underscores and leave the original working RegEx to get the proper
              // mask components
              angular.forEach(maskCaretMap, function (value) {
                maskPlaceholderChars[value] = '_';
              });
            }
            maskPlaceholderCopy = maskPlaceholderChars.join('');
            components = maskPlaceholderCopy.replace(/[_]+/g, '_').split('_');
            components = components.filter(function (s) {
              return s !== '';
            });

            // need a string search offset in cases where the mask contains multiple identical components
            // E.g., a mask of 99.99.99-999.99
            var offset = 0;
            return components.map(function (c) {
              var componentPosition = maskPlaceholderCopy.indexOf(c, offset);
              offset = componentPosition + 1;
              return {
                value: c,
                position: componentPosition
              };
            });
          }

          function processRawMask (mask) {
            var characterCount = 0;

            maskCaretMap = [];
            maskPatterns = [];
            maskPlaceholder = '';

            if (angular.isString(mask)) {
              minRequiredLength = 0;

              var isOptional = false,
                numberOfOptionalCharacters = 0,
                splitMask = mask.split('');

              var inEscape = false;
              angular.forEach(splitMask, function (chr, i) {
                if (inEscape) {
                  inEscape = false;
                  maskPlaceholder += chr;
                  characterCount++;
                } else if (linkOptions.escChar === chr) {
                  inEscape = true;
                } else if (linkOptions.maskDefinitions[chr]) {
                  maskCaretMap.push(characterCount);

                  maskPlaceholder += getPlaceholderChar(i - numberOfOptionalCharacters);
                  maskPatterns.push(linkOptions.maskDefinitions[chr]);

                  characterCount++;
                  if (!isOptional) {
                    minRequiredLength++;
                  }

                  isOptional = false;
                } else if (chr === '?') {
                  isOptional = true;
                  numberOfOptionalCharacters++;
                } else {
                  maskPlaceholder += chr;
                  characterCount++;
                }
              });
            }
            // Caret position immediately following last position is valid.
            maskCaretMap.push(maskCaretMap.slice().pop() + 1);

            maskComponents = getMaskComponents();
            maskProcessed = maskCaretMap.length > 1;
          }

          var prevValue = iElement.val();
          function blurHandler () {
            if (linkOptions.clearOnBlur || ((linkOptions.clearOnBlurPlaceholder) && (value.length === 0) && iAttrs.placeholder)) {
              oldCaretPosition = 0;
              oldSelectionLength = 0;
              if (!isValid || value.length === 0) {
                valueMasked = '';
                iElement.val('');
                scope.$apply(function () {
                  // only $setViewValue when not $pristine to avoid changing $pristine state.
                  if (!controller.$pristine) {
                    controller.$setViewValue('');
                  }
                });
              }
            }
            // Check for different value and trigger change.
            // Check for different value and trigger change.
            if (value !== prevValue) {
              // #157 Fix the bug from the trigger when backspacing exactly on the first letter (emptying the field)
              // and then blurring out.
              // Angular uses html element and calls setViewValue(element.value.trim()), setting it to the trimmed mask
              // when it should be empty
              var currentVal = iElement.val();
              var isTemporarilyEmpty = value === '' && currentVal && angular.isDefined(iAttrs.tipMaskPlaceholderChar) && iAttrs.tipMaskPlaceholderChar === 'space';
              if (isTemporarilyEmpty) {
                iElement.val('');
              }
              triggerChangeEvent(iElement[0]);
              if (isTemporarilyEmpty) {
                iElement.val(currentVal);
              }
            }
            prevValue = value;
          }

          function triggerChangeEvent (element) {
            var change;
            if (angular.isFunction(window.Event) && !element.fireEvent) {
              // modern browsers and Edge
              try {
                change = new Event('change', {
                  view: window,
                  bubbles: true,
                  cancelable: false
                });
              } catch (ex) {
                // this is for certain mobile browsers that have the Event object
                // but don't support the Event constructor #168
                change = document.createEvent('HTMLEvents');
                change.initEvent('change', false, true);
              } finally {
                element.dispatchEvent(change);
              }
            } else if ('createEvent' in document) {
              // older browsers
              change = document.createEvent('HTMLEvents');
              change.initEvent('change', false, true);
              element.dispatchEvent(change);
            } else if (element.fireEvent) {
              // IE <= 11
              element.fireEvent('onchange');
            }
          }

          function mouseDownUpHandler (e) {
            if (e.type === 'mousedown') {
              iElement.bind('mouseout', mouseoutHandler);
            } else {
              iElement.unbind('mouseout', mouseoutHandler);
            }
          }

          iElement.bind('mousedown mouseup', mouseDownUpHandler);

          function mouseoutHandler () {
            /* jshint validthis: true */
            oldSelectionLength = getSelectionLength(this);
            iElement.unbind('mouseout', mouseoutHandler);
          }

          function keydownHandler (e) {
            /* jshint validthis: true */
            var isKeyBackspace = e.which === 8,
              caretPos = getCaretPosition(this) - 1 || 0, // value in keydown is pre change so bump caret position back to simulate post change
              isCtrlZ = e.which === 90 && e.ctrlKey; // ctrl+z pressed

            if (isKeyBackspace) {
              while (caretPos >= 0) {
                if (isValidCaretPosition(caretPos)) {
                  // re-adjust the caret position.
                  // Increment to account for the initial decrement to simulate post change caret position
                  setCaretPosition(this, caretPos + 1);
                  break;
                }
                caretPos--;
              }
              preventBackspace = caretPos === -1;
            }

            if (isCtrlZ) {
              // prevent IE bug - value should be returned to initial state
              iElement.val('');
              e.preventDefault();
            }
          }

          function eventHandler (e) {
            /* jshint validthis: true */
            e = e || {};
            // Allows more efficient minification
            var eventWhich = e.which,
              eventType = e.type;

            // Prevent shift and ctrl from mucking with old values
            if (eventWhich === 16 || eventWhich === 91) {
              return;
            }

            var val = iElement.val(),
              valOld = oldValue,
              valMasked,
              valAltered = false,
              valUnmasked = unmaskValue(val),
              valUnmaskedOld = oldValueUnmasked,
              caretPos = getCaretPosition(this) || 0,
              caretPosOld = oldCaretPosition || 0,
              caretPosDelta = caretPos - caretPosOld,
              caretPosMin = maskCaretMap[0],
              caretPosMax = maskCaretMap[valUnmasked.length] || maskCaretMap.slice().shift(),
              selectionLenOld = oldSelectionLength || 0,
              isSelected = getSelectionLength(this) > 0,
              wasSelected = selectionLenOld > 0,
              // Case: Typing a character to overwrite a selection
              isAddition = (val.length > valOld.length) || (selectionLenOld && val.length > valOld.length - selectionLenOld),
              // Case: Delete and backspace behave identically on a selection
              isDeletion = (val.length < valOld.length) || (selectionLenOld && val.length === valOld.length - selectionLenOld),
              isSelection = (eventWhich >= 37 && eventWhich <= 40) && e.shiftKey, // Arrow key codes

              isKeyLeftArrow = eventWhich === 37,
              // Necessary due to "input" event not providing a key code
              isKeyBackspace = eventWhich === 8 || (eventType !== 'keyup' && isDeletion && (caretPosDelta === -1)),
              isKeyDelete = eventWhich === 46 || (eventType !== 'keyup' && isDeletion && (caretPosDelta === 0) && !wasSelected),
              // Handles cases where caret is moved and placed in front of invalid maskCaretMap position. Logic below
              // ensures that, on click or leftward caret placement, caret is moved leftward until directly right of
              // non-mask character. Also applied to click since users are (arguably) more likely to backspace
              // a character when clicking within a filled input.
              caretBumpBack = (isKeyLeftArrow || isKeyBackspace || eventType === 'click') && caretPos > caretPosMin;

            oldSelectionLength = getSelectionLength(this);

            // These events don't require any action
            if (isSelection || (isSelected && (eventType === 'click' || eventType === 'keyup' || eventType === 'focus'))) {
              return;
            }

            if (isKeyBackspace && preventBackspace) {
              iElement.val(maskPlaceholder);
              // This shouldn't be needed but for some reason after aggressive backspacing the controller $viewValue is incorrect.
              // This keeps the $viewValue updated and correct.
              scope.$apply(function () {
                controller.$setViewValue(''); // $setViewValue should be run in angular context, otherwise the changes will be invisible to angular and user code.
              });
              setCaretPosition(this, caretPosOld);
              return;
            }

            // Value Handling
            // ==============

            // User attempted to delete but raw value was unaffected--correct this grievous offense
            if ((eventType === 'input') && isDeletion && !wasSelected && valUnmasked === valUnmaskedOld) {
              while (isKeyBackspace && caretPos > caretPosMin && !isValidCaretPosition(caretPos)) {
                caretPos--;
              }
              while (isKeyDelete && caretPos < caretPosMax && maskCaretMap.indexOf(caretPos) === -1) {
                caretPos++;
              }
              var charIndex = maskCaretMap.indexOf(caretPos);
              // Strip out non-mask character that user would have deleted if mask hadn't been in the way.
              valUnmasked = valUnmasked.substring(0, charIndex) + valUnmasked.substring(charIndex + 1);

              // If value has not changed, don't want to call $setViewValue, may be caused by IE raising input event due to placeholder
              if (valUnmasked !== valUnmaskedOld) { valAltered = true; }
            }

            // Update values
            valMasked = maskValue(valUnmasked);

            oldValue = valMasked;
            oldValueUnmasked = valUnmasked;

            // additional check to fix the problem where the viewValue is out of sync with the value of the element.
            // better fix for commit 2a83b5fb8312e71d220a497545f999fc82503bd9 (I think)
            if (!valAltered && val.length > valMasked.length) { valAltered = true; }

            iElement.val(valMasked);

            // we need this check.  What could happen if you don't have it is that you'll set the model value without the user
            // actually doing anything.  Meaning, things like pristine and touched will be set.
            if (valAltered) {
              scope.$apply(function () {
                controller.$setViewValue(valMasked); // $setViewValue should be run in angular context, otherwise the changes will be invisible to angular and user code.
              });
            }

            // Caret Repositioning
            // ===================

            // Ensure that typing always places caret ahead of typed character in cases where the first char of
            // the input is a mask char and the caret is placed at the 0 position.
            if (isAddition && (caretPos <= caretPosMin)) {
              caretPos = caretPosMin + 1;
            }

            if (caretBumpBack) {
              caretPos--;
            }

            // Make sure caret is within min and max position limits
            caretPos = caretPos > caretPosMax ? caretPosMax : caretPos < caretPosMin ? caretPosMin : caretPos;

            // Scoot the caret back or forth until it's in a non-mask position and within min/max position limits
            while (!isValidCaretPosition(caretPos) && caretPos > caretPosMin && caretPos < caretPosMax) {
              caretPos += caretBumpBack ? -1 : 1;
            }

            if ((caretBumpBack && caretPos < caretPosMax) || (isAddition && !isValidCaretPosition(caretPosOld))) {
              caretPos++;
            }
            oldCaretPosition = caretPos;
            setCaretPosition(this, caretPos);
          }

          function isValidCaretPosition (pos) {
            return maskCaretMap.indexOf(pos) > -1;
          }

          function getCaretPosition (input) {
            if (!input) { return 0; }
            if (input.selectionStart !== undefined) {
              return input.selectionStart;
            } else if (document.selection) {
              if (isFocused(iElement[0])) {
                // Curse you IE
                input.focus();
                var selection = document.selection.createRange();
                selection.moveStart('character', input.value ? -input.value.length : 0);
                return selection.text.length;
              }
            }
            return 0;
          }

          function setCaretPosition (input, pos) {
            if (!input) { return 0; }
            if (input.offsetWidth === 0 || input.offsetHeight === 0) {
              return; // Input's hidden
            }
            if (input.setSelectionRange) {
              if (isFocused(iElement[0])) {
                input.focus();
                input.setSelectionRange(pos, pos);
              }
            } else if (input.createTextRange) {
              // Curse you IE
              var range = input.createTextRange();
              range.collapse(true);
              range.moveEnd('character', pos);
              range.moveStart('character', pos);
              range.select();
            }
          }

          function getSelectionLength (input) {
            if (!input) { return 0; }
            if (input.selectionStart !== undefined) {
              return (input.selectionEnd - input.selectionStart);
            }
            if (window.getSelection) {
              return (window.getSelection().toString().length);
            }
            if (document.selection) {
              return (document.selection.createRange().text.length);
            }
            return 0;
          }

          // https://developer.mozilla.org/en-US/docs/JavaScript/Reference/Global_Objects/Array/indexOf
          if (!Array.prototype.indexOf) {
            Array.prototype.indexOf = function (searchElement /*, fromIndex */) {
              if (this === null) {
                throw new TypeError();
              }
              var t = Object(this);
              var len = t.length >>> 0;
              if (len === 0) {
                return -1;
              }
              var n = 0;
              if (arguments.length > 1) {
                n = Number(arguments[1]);
                if (n !== n) { // shortcut for verifying if it's NaN
                  n = 0;
                } else if (n !== 0 && n !== Infinity && n !== -Infinity) {
                  n = (n > 0 || -1) * Math.floor(Math.abs(n));
                }
              }
              if (n >= len) {
                return -1;
              }
              var k = n >= 0 ? n : Math.max(len - Math.abs(n), 0);
              for (; k < len; k++) {
                if (k in t && t[k] === searchElement) {
                  return k;
                }
              }
              return -1;
            };
          }
        };
      }
    };
  }
  ]);

'use strict';
/*
 Instruction on how to use new error handling factory

 Old style: showNotification(tipErrorHandler.handleClientError(e.xhr));
 New style: tipErrorHandler.handle($scope.ERRORS.SDS.CLIENT_ERROR)(e.xhr)

 1. Only one method handle()
 2. It uses CONSTANT to get proper error handler function : All Errors are defined in tipuiConfig - sdsErrors/anaErrors/generalError objects.
 3. Returned error handler function have two arguments: first - xhr object, and second (optional) - customOptions object.
 4. To all returned handlers functions can be passed customOptions object with property 'customGeneralMessage'.
 Like this: tipErrorHandler.handle(tipuiConfig.sdsErrors.CLIENT_ERROR)(e.xhr,{customGeneralMessage: 'Custom general error message'}).
 Then if no case was found in handler it fall backs to generalErrorHandler with this custom mesage.
 */
angular.module('tipui.common')
/* .factory('tipHttpRequestInterceptor', ['$q', '$timeout', '$injector', function ($q, $timeout, $injector) {
		return {
			responseError: function (response) {
				if (response.status > 0) {
					var $state = $injector.get('$state');
					$timeout(function () {
						$state.go('app.error', {status : response.status});
					}, 300);
				}
				return response;
			}
		};
	}]) */
  .factory('tipErrorHandler', ['tipuiConfig', function (tipuiConfig) {
    var createErrorObject = function (key, messages) {
      return {
        key: key,
        messages: messages
      };
    };

    var errorHandlers = {}; // The Map of registered error handlers

    // ----- Creating GENERAL_ERROR_HANDLER -----
    var generalErrorHandler = function (xhr, customOptions) {
      var generalErrorMessage = 'The search service is temporarily unavailable due to scheduled maintenance or capacity problems. Please try again later.';
      return customOptions !== undefined && customOptions.customGeneralMessage !== undefined ? createErrorObject('GENERAL_ERROR', [customOptions.customGeneralMessage]) : createErrorObject('GENERAL_ERROR', [generalErrorMessage]);
    };
    // ----- End of Creating GENERAL_ERROR_HANDLER -----

    // ----- Creating CLIENT_ERROR_HANDLER -----
    var clientErrorHandler = function (xhr, customOptions) {
      if (xhr.status === 404) {
        return createErrorObject('NOT_FOUND', ['Client was not found.']);
      } else if (xhr.status === 403 && angular.isDefined(xhr.responseJSON.error)) {
        return createErrorObject('PERMISSION_DENIED', [xhr.responseJSON.error.message]);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating CLIENT_ERROR_HANDLER -----

    // ----- Creating ENTITY_ERROR_HANDLER -----
    /*
		 ENTITY_ERROR_HANDLER on 422 status uses customOptions.entityDetails property
		 */
    var entityErrorHandler = function (xhr, customOptions) {
      if (xhr.status === 404) {
        return createErrorObject('NOT_FOUND', ['Entity was not found.']);
      } else if (xhr.status === 403 && angular.isDefined(xhr.responseJSON.error)) {
        return createErrorObject('PERMISSION_DENIED', [xhr.responseJSON.error.message]);
      }

      if (xhr.status === 422) {
        if (angular.isDefined(xhr.responseJSON.Errors.TaxId) && angular.isObject(xhr.responseJSON.Entity)) {
          var entity = xhr.responseJSON.Entity;

          return createErrorObject('ENTITY_TAXID_EXISTS', ['The <b>Entity Tax ID</b> entered already exists for <b>' + entity.ClientNumber + '</b>, <b>' + entity.ClientName + '</b>',
            ' &nbsp; ',
            '&nbsp; <b>Entity Information</b>: ',
            ' &nbsp; ',
            '&nbsp; Entity Name: <b>' + entity.Name + '</b>',
            '&nbsp; Entity Type: <b>' + entity.TypeName + '</b>',
            '&nbsp; Tax ID: <b>' + entity.TaxId + '</b>',
            '&nbsp; Address 1: <b>' + entity.Address1 + '</b>',
            '&nbsp; Address 2: <b>' + entity.Address2 + '</b>',
            '&nbsp; City: <b>' + entity.City + '</b>',
            '&nbsp; State: <b>' + entity.State + '</b>',
            '&nbsp; Postal Code: <b>' + entity.PostalCode + '</b>',
            '&nbsp; Country: <b>' + entity.Country + '</b>']
          );
        }
        if (angular.isDefined(xhr.responseJSON.Errors.IsDeleted) && angular.isDefined(customOptions) && angular.isDefined(customOptions.entityDetails)) {
          return createErrorObject('ENTITY_ALREADY_DELETED', ['The Entity ' + customOptions.entityDetails.TaxId + ' is deleted already. It can\'t be modified.']);
        }
        var errors = [];
        angular.forEach(xhr.responseJSON.Errors, function (error) {
          errors.push(error);
        });
        return createErrorObject('GENERAL_ERROR', errors);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };

    // ----- End of Creating ENTITY_ERROR_HANDLER -----

    // ----- Creating BATCH_ENTITY_ERROR_HANDLER -----

    var batchEntityErrorHandler = function (xhr, customOptions) {
      if (xhr.status === 422) {
        var errors = [];
        angular.forEach(xhr.data, function (dataItem) {
          if (!dataItem.IsValid) {
            angular.forEach(Object.keys(dataItem.Errors), function (keyItem) {
              angular.forEach(dataItem.Errors[keyItem], function (errorItem) {
                errors.push(errorItem);
              });
            });
          }
        });
        return createErrorObject('BATCH_ERROR', errors);
      } else if (xhr.status === 403 && angular.isDefined(xhr.data.error)) {
        return createErrorObject('PERMISSION_DENIED', [xhr.data.error.message]);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating BATCH_ENTITY_ERROR_HANDLER -----

    // ----- Creating JX_COUNTRY_ERROR_HANDLER -----
    var jxCountryErrorHandler = function (xhr, customOptions) {
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating JX_COUNTRY_ERROR_HANDLER -----

    // ----- Creating DELOITE_USER_ERROR_HANDLER -----
    var deloitteUserErrorHandler = function (xhr, customOptions) {
      if (xhr.status === 404) {
        return createErrorObject('NOT_FOUND', ['User was not found.']);
      }
      if (xhr.status === 403) {
        return createErrorObject('NOT_FORBIDDEN', ['You do not have permission to perform this action. TO request access, please send an email to: US Tax Platform Support (US) Taxplatform@deloitte.com.']);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating DELOITE_USER_ERROR_HANDLER -----

    // ----- Creating NON_DELOITE_USER_ERROR_HANDLER -----
    var nonDeloitteUserErrorHandler = function (xhr, customOptions) {
      if (xhr.status === 404) {
        return createErrorObject('NOT_FOUND', ['User was not found.']);
      }
      if (xhr.status === 403) {
        return createErrorObject('NOT_FORBIDDEN', ['You do not have permission to perform this action. TO request access, please send an email to: US Tax Platform Support (US) Taxplatform@deloitte.com.']);
      }
      if (xhr.status === 422) {
        var errors = [];
        angular.forEach(xhr.responseJSON, function (response) {
          angular.forEach(response.Errors, function (error) {
            errors.push(error);
          });
        });
        return createErrorObject('GENERAL_ERROR', errors);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating NON_DELOITE_USER_ERROR_HANDLER -----

    // ----- Creating SEND_EMAIL_INVITE_ERROR_HANDLER -----
    var sendEmailInviteErrorHandler = function (xhr, customOptions) {
      if (xhr.error) {
        return createErrorObject('GENERAL_ERROR', [xhr.error.message]);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating SEND_EMAIL_INVITE_ERROR_HANDLER -----

    // ----- Creating SEND_PASSWORD_RESET_ERROR_HANDLER -----
    var sendPasswordResetErrorHandler = function (xhr, customOptions) {
      if (xhr.error) {
        return createErrorObject('GENERAL_ERROR', [xhr.error.message]);
      }
      return (customOptions !== undefined && customOptions.customGeneralMessage !== undefined)
        ? errorHandlers[tipuiConfig.generalError](xhr, customOptions.customGeneralMessage)
        : errorHandlers[tipuiConfig.generalError]();
    };
    // ----- End of Creating SEND_PASSWORD_RESET_ERROR_HANDLER -----

    // ----- Registering error handlers -----

    errorHandlers[tipuiConfig.generalError] = generalErrorHandler; // General error handler

    errorHandlers[tipuiConfig.sdsErrors.CLIENT_ERROR] = clientErrorHandler; // Client error handler
    errorHandlers[tipuiConfig.sdsErrors.ENTITY_ERROR] = entityErrorHandler; // Entity error handler
    errorHandlers[tipuiConfig.sdsErrors.BATCH_ENTITY_ERROR] = batchEntityErrorHandler; // Batch entity error handler
    errorHandlers[tipuiConfig.sdsErrors.JX_COUNTRY_ERROR] = jxCountryErrorHandler; // Jx Country error handler

    errorHandlers[tipuiConfig.anaErrors.DELOITE_USER_ERROR] = deloitteUserErrorHandler; // Deloite user error handler
    errorHandlers[tipuiConfig.anaErrors.NON_DELOITE_USER_ERROR] = nonDeloitteUserErrorHandler; // Deloite user error handler
    errorHandlers[tipuiConfig.anaErrors.SEND_EMAIL_INVITE_ERROR] = sendEmailInviteErrorHandler; // Send email invite error handler
    errorHandlers[tipuiConfig.anaErrors.SEND_PASSWORD_RESET_ERROR] = sendPasswordResetErrorHandler; // Send password error handler

    // ----- End of Registering error handlers -----

    return {
      handle: function (error) {
        console.log(error);
        console.log(errorHandlers[error]);
        return error !== undefined ? errorHandlers[error] : errorHandlers[tipuiConfig.generalError];
      }
    };
  }]);

'use strict';

angular.module('tipui.common')
  .factory('tipHelperFactory', [function () {
    return {
      createGuid: function () {
        function _p8 (s) {
          var p = (Math.random().toString(16) + '000000000').substr(2, 8);
          return s ? '-' + p.substr(0, 4) + '-' + p.substr(4, 4) : p;
        }
        return _p8() + _p8(true) + _p8(true) + _p8();
      }
    };
  }]);

'use strict';

/**
 * @module tipui.core.currency-filter
 * @description Currency filter component
 * @member tipui.core
 * @namespace tipui.core.currency-filter
 */

angular.module('tipui.core.currency-filter', []);

'use strict';

/**
 * @class tipCurrency
 * @description Currency filter component
 * @member tipui.core.
 * @namespace tipui.core.currency-filter
 */

angular.module('tipui.core.currency-filter')
  .filter('tipCurrency', [ function () {
    return function (number, code, html) {
      var out = '';

      if (isNaN(number) || number < 1) {
        out += number;

        return out;
      } else if (angular.isDefined(code) && angular.isUndefined(html) || angular.isDefined(code) && angular.isDefined(html) && html === false) {
        code = code.toLowerCase();

        var currencies = [
          { code: 'ALL', symbol: 'Lek' },
          { code: 'AFN', symbol: '؋' },
          { code: 'ARS', symbol: '$' },
          { code: 'AWG', symbol: 'ƒ' },
          { code: 'AUD', symbol: '$' },
          { code: 'AZN', symbol: 'ман' },
          { code: 'BSD', symbol: '$' },
          { code: 'BBD', symbol: '$' },
          { code: 'BYR', symbol: 'p.' },
          { code: 'BZD', symbol: 'BZ$' },
          { code: 'BMD', symbol: '$' },
          { code: 'BOB', symbol: '$b' },
          { code: 'BAM', symbol: 'KM' },
          { code: 'BWP', symbol: 'P' },
          { code: 'BGN', symbol: 'лв' },
          { code: 'BRL', symbol: 'R$' },
          { code: 'BND', symbol: '$' },
          { code: 'KHR', symbol: '៛' },
          { code: 'CAD', symbol: '$' },
          { code: 'KYD', symbol: '$' },
          { code: 'CLP', symbol: '$' },
          { code: 'CNY', symbol: '¥' },
          { code: 'COP', symbol: '$' },
          { code: 'CRC', symbol: '₡' },
          { code: 'HRK', symbol: 'kn' },
          { code: 'CUP', symbol: '₱' },
          { code: 'CZK', symbol: 'Kč' },
          { code: 'DKK', symbol: 'kr' },
          { code: 'DOP', symbol: 'RD$' },
          { code: 'XCD', symbol: '$' },
          { code: 'EGP', symbol: '£' },
          { code: 'SVC', symbol: '$' },
          { code: 'EUR', symbol: '€' },
          { code: 'FKP', symbol: '£' },
          { code: 'FJD', symbol: '$' },
          { code: 'GHS', symbol: '¢' },
          { code: 'GIP', symbol: '£' },
          { code: 'GTQ', symbol: 'Q' },
          { code: 'GGP', symbol: '£' },
          { code: 'GYD', symbol: '$' },
          { code: 'HNL', symbol: 'L' },
          { code: 'HKD', symbol: '$' },
          { code: 'HUF', symbol: 'Ft' },
          { code: 'ISK', symbol: 'kr' },
          { code: 'INR', symbol: '' },
          { code: 'IDR', symbol: 'Rp' },
          { code: 'IRR', symbol: '﷼' },
          { code: 'IMP', symbol: '£' },
          { code: 'ILS', symbol: '₪' },
          { code: 'JMD', symbol: 'J$' },
          { code: 'JPY', symbol: '¥' },
          { code: 'JEP', symbol: '£' },
          { code: 'KZT', symbol: 'лв' },
          { code: 'KPW', symbol: '₩' },
          { code: 'KRW', symbol: '₩' },
          { code: 'KGS', symbol: 'лв' },
          { code: 'LAK', symbol: '₭' },
          { code: 'LBP', symbol: '£' },
          { code: 'LRD', symbol: '$' },
          { code: 'MKD', symbol: 'ден' },
          { code: 'MYR', symbol: 'RM' },
          { code: 'MUR', symbol: '₨' },
          { code: 'MXN', symbol: '$' },
          { code: 'MNT', symbol: '₮' },
          { code: 'MZN', symbol: 'MT' },
          { code: 'NAD', symbol: '$' },
          { code: 'NPR', symbol: '₨' },
          { code: 'ANG', symbol: 'ƒ' },
          { code: 'NZD', symbol: '$' },
          { code: 'NIO', symbol: 'C$' },
          { code: 'NGN', symbol: '₦' },
          { code: 'KPW', symbol: '₩' },
          { code: 'NOK', symbol: 'kr' },
          { code: 'OMR', symbol: '﷼' },
          { code: 'PKR', symbol: '₨' },
          { code: 'PAB', symbol: 'B/.' },
          { code: 'PYG', symbol: 'Gs' },
          { code: 'PEN', symbol: 'S/.' },
          { code: 'PHP', symbol: '₱' },
          { code: 'PLN', symbol: 'zł' },
          { code: 'QAR', symbol: '﷼' },
          { code: 'RON', symbol: 'lei' },
          { code: 'RUB', symbol: 'руб' },
          { code: 'SHP', symbol: '£' },
          { code: 'SAR', symbol: '﷼' },
          { code: 'RSD', symbol: 'Дин.' },
          { code: 'SCR', symbol: '₨' },
          { code: 'SGD', symbol: '$' },
          { code: 'SBD', symbol: '$' },
          { code: 'SOS', symbol: 'S' },
          { code: 'ZAR', symbol: 'R' },
          { code: 'KRW', symbol: '₩' },
          { code: 'LKR', symbol: '₨' },
          { code: 'SEK', symbol: 'kr' },
          { code: 'CHF', symbol: 'CHF' },
          { code: 'SRD', symbol: '$' },
          { code: 'SYP', symbol: '£' },
          { code: 'TWD', symbol: 'NT$' },
          { code: 'THB', symbol: '฿' },
          { code: 'TTD', symbol: 'TT$' },
          { code: 'TRY', symbol: '' },
          { code: 'TVD', symbol: '$' },
          { code: 'UAH', symbol: '₴' },
          { code: 'GBP', symbol: '£' },
          { code: 'USD', symbol: '$' },
          { code: 'UYU', symbol: '$U' },
          { code: 'UZS', symbol: 'лв' },
          { code: 'VEF', symbol: 'Bs' },
          { code: 'VND', symbol: '₫' },
          { code: 'YER', symbol: '﷼' },
          { code: 'ZWD', symbol: 'Z$' }
        ];

        var selectedCurrency = currencies.filter(function (o) {
          var lowerCased = o.code.toLowerCase();
          return lowerCased === code;
        });

        out += selectedCurrency[0].symbol + number;

        return out;
      } else {
        code = code.toLowerCase();
        out += '<span class="currency currency-' + code + '">' + number + '</span>';
        return out;
      }
    };
  }]);

'use strict';

/**
 * @class tipNotification
 * @description Service for handling error dialogs
 * @member tipui
 * @namespace tipui.common
 */
angular.module('tipui.common')
  .provider('tipNotification', function () {
    // default settings
    var settings = {
      toasterDismissTimeout: 5000,
      toasterAutoDismiss: {
        danger: false,
        warning: true,
        success: true,
        informative: true
      },
      toasterDefaultMessageType: 'danger',
      dialogAnimationsEnabled: true
    };

    var messageTypes = ['danger', 'warning', 'success', 'informative'];

    return {

      /**
			 * @description Set default timeout for all toaster auto-dismissable messages
			 * @param timeout in milliseconds
			 */
      setToasterDismissTimeout: function (timeout) {
        settings.toasterDismissTimeout = timeout;
        return this;
      },

      /**
			 * @description Make specific type of messages auto-dismissable by default
			 * @param {String} messageType - danger | warning | success
			 * @param {Boolean} value - true to make messages of that type auto-dismissable
			 */
      setToasterAutoDismiss: function (messageType, value) {
        settings.toasterAutoDismiss[messageType] = !!value;
        return this;
      },

      /**
			 * @description Enable or disable dialogs animations
			 * @param {Boolean} value - true (default) to enable
			 */
      setDialogAnimationsEnabled: function (value) {
        settings.dialogAnimationsEnabled = !!value;
        return this;
      },

      $get: ['$uibModal', '$log', function ($uibModal, $log) {
        return {

          /**
					 * @function showErrorDialog
					 * @description shows error in modal window
					 * @member tipNotification
					 * @param {Array} errors - array of error strings
					 * @param {String} header - header of error popup
					 * @param {String} module - module name to show on popup title: {{module}} : {{header}}
					 */
          showErrorDialog: function (errors, header, module) {
            $uibModal.open({
              animation: settings.dialogAnimationsEnabled,
              templateUrl: 'components/tipui/common/templates/tip-error-modal.html',
              controller: 'ErrorModalCtrl',
              resolve: {
                errors: function () {
                  var errorObj = {
                    errors: errors,
                    header: header,
                    module: module
                  };
                  return errorObj;
                }
              }
            });
          },

          /**
					 * @function showToasterMessage
					 * @description shows toaster message from tipToasterMsg directive
					 * @member tipNotification
					 * @param {String} text - message to be displayed
					 * @param {String} [messageType='danger'] - danger | warning | success
					 * @param {Object} [linkObject] - can be 'sref : { label: 'label', link: 'link' }' or 'href : { label: 'label', link: 'link' }'
					 * @param {Boolean} [autoDismiss] - make message auto disappear after default or specified timeout
					 * @param {Number} [timeout] - time in milliseconds after which message is auto-dismissed. This param is ignored if `autoDismiss` is set to `false`
					 * @param {Number} [messageId] - message id, required to prevent display similar messages
					 * @param {Function} [messageCallBack] - message close callback function
					 */

          showToasterMessage: function (text, messageType, linkObject, autoDismiss, timeout, messageId, messageCallBack) {
            if (!text) {
              $log.warn('No message text provided!');
            }
            if (messageType && !~messageTypes.indexOf(messageType)) {
              $log.warn('Unknown message type: ' + messageType + '. Defaulting to ' + settings.toasterDefaultMessageType);
              messageType = null;
            }
            if (angular.isUndefined(messageId) || messageId === null) {
              messageId = Math.random() * 1e20;
            }
            this.toasterEvents = (this.toasterEvents) ? this.toasterEvents : [];
            this.toasterEvents.push({
              messageId: messageId,
              text: text,
              messageType: messageType || settings.toasterDefaultMessageType,
              linkObject: linkObject,
              autoDismiss: !!((autoDismiss === undefined) ? settings.toasterAutoDismiss[messageType] : autoDismiss),
              timeout: isNaN(timeout) ? settings.toasterDismissTimeout : timeout,
              messageCallBack: messageCallBack
            }
            );
          },

          /**
					 * @function closeToasterMessage
					 * @description close toaster message from tipToasterMsg directive
					 * @member tipNotification
					 * @param {object or number} message - message object or messageId to be closed
					 */
          closeToasterMessage: function (message) {
            if (typeof message === 'object') {
              var toasterEvent = angular.copy(message);
              toasterEvent.close = true;
              this.toasterEvents.push(toasterEvent);
            } else {
              this.toasterEvents.push({
                messageId: message,
                close: true
              });
            }
          }
        };
      }]
    };
  });

'use strict';

/**
 * @memberOf 'tipui.common'
 * @description This service used for parametrized navigation, container for any $stateParams
 */
angular.module('tipui.common').factory('tipStateParamsService', [function () {
  var stateParamsMap = {};
  return {
    /**
		 * Get $stateParam value from the map of $stateParams
		 * @param {string} $stateParam name
		 * @returns (string) $stateParam value
		 */
    getStateParam: function (stateParamsName) {
      return stateParamsMap[stateParamsName];
    },

    /**
		 * Set $stateParam name-value in the map of $stateParams
		 * @param {string} $stateParam name
		 * @param {string} $stateParam value
		 */
    setStateParam: function (stateParamsName, stateParamsValue) {
      stateParamsMap[stateParamsName] = stateParamsValue;
    }
  };
}]);

'use strict';

angular.module('tipui.core.grid', ['kendo.directives', 'ui.bootstrap', 'tipui.common', 'tipui.core.config']);

'use strict';

/**
 * @module tipui.core.quick-links
 * @description Module to display list of Quick Links
 * @member tipui.core
 * @namespace tipui.core.quick-links
 */
angular.module('tipui.core.quick-links', []);

'use strict';

angular.module('tipui.core.quick-links', [])
  .directive('tipQuickLinks', ['$window', '$state', '$location', 'tipMessageBus', 'tipuiConfig',
    function ($window, $state, $location, tipMessageBus, tipuiConfig) {
      return {
        restrict: 'E',
        templateUrl: 'components/tipui/core/quick-links/tip-quick-links.html',
        replace: true,
        scope: {
          groupedLinks: '='
        },
        controller: function ($scope) {
          var vm = $scope;
          vm.openLink = function (quickLink) {
            switch (quickLink.type) {
              case 'EXTERNAL':
                $window.open(quickLink.sref);
                break;
              case 'LOCATION_URL':
                $location.url(quickLink.sref);
                break;
              case 'STATE':
                $state.go(quickLink.sref).then(function () {
                  tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'navigation.module.select',
                    data: {
                      module: tipuiConfig.currentModule
                    }
                  });
                });
                break;
            }
          };
        }
      };
    }]);

'use strict';

/**
 * @module tipui.core.loader
 * @description General loader component for app
 * @member tipui.core
 * @namespace tipui.core.loader
 */
angular.module('tipui.core.loader', []).config(['tipLoaderProvider', function (tipLoaderProvider) {
  tipLoaderProvider.start();
}])
  .run(['tipLoader', '$timeout', '$rootScope', function (tipLoader, $timeout, $rootScope) {
    var unwatch = $rootScope.$on('$stateChangeSuccess', function () {
      $timeout(function () {
        tipLoader.stop();
        unwatch();
      }, 1000);
    });
  }]);

'use strict';

/**
 * @class tipLoader
 * @description Provider for inject loader to html
 * @member tipui.core
 * @namespace tipui.core.loader
 */
angular.module('tipui.core.loader')
  .provider('tipLoader', function () {
    var provider = this;

    this.target = 'body';
    this.spinnerTitle = 'Loading...';
    this.spinnerComponentContainerTemplate = '<div class="tip-loading-component"><div class="tip-loading-container"></div></div>';
    this.tickTemplate = '<div class="tick"></div>';
    this.spinnerClass = '.tip-loading';
    this.spinnerComponentClass = '.tip-loading-component';
    this.countOfTicks = 25;
    this.defaultComponentLoaderSize = 'sm';
    this.defaultPageLoaderSize = 'lg';
    this.spinnerContainerTemplate = function (title) {
      return '<div class="tip-loading"><div class="tip-loading-text">' + (title || this.spinnerTitle) + '</div><div class="tip-loading-container"></div></div>';
    };

    /**
		 * @function setDefaultComponentLoaderSize
		 * @description set default size of component level loader
		 * @member tipLoader
		 * @param {String} [size] - loader size
		 */
    this.setDefaultComponentLoaderSize = function (size) {
      this.defaultLoaderSize = size;
    };

    /**
		 * @function setDefaultPageLoaderSize
		 * @description set default size of page level loader
		 * @member tipLoader
		 * @param {String} [size] - loader size
		 */
    this.setDefaultPageLoaderSize = function (size) {
      this.defaultPageLoaderSize = size;
    };

    /**
		 * @function setCustomLoaderTitle
		 * @description set custom title for loading spinner
		 * @member tipLoader
		 * @param {String} [title] - custom spinner title
		 */
    this.setCustomLoaderTitle = function (title) {
      provider.spinnerTitle = title;
    };

    /**
		 * @function start
		 * @description add page level loader to html
		 * @member tipLoader
		 * @param {HTMLElement|String} [target] - element or selector to which loader is added
		 * @param {String} [size] - loader size
		 * @param {String} [title] - loader title
		 */
    this.start = function (target, size, title) {
      target = target || provider.target;
      size = size || provider.defaultPageLoaderSize;
      var loader = $(provider.spinnerContainerTemplate(title));
      var container = loader.find('.tip-loading-container');
      for (var i = 0; i < provider.countOfTicks; i++) {
        container.append(provider.tickTemplate);
      }
      loader.find('.tip-loading-container').addClass(size);
      angular.element(target).append(loader);
    };
    /**
		 * @function stop
		 * @description remove page level loader from html
		 * @member tipLoader
		 * @param {HTMLElement|String} [target] - element or selector from which loader is removed
		 */
    this.stop = function (target) {
      target = target || provider.target;
      angular.element(target).find(provider.spinnerClass).remove();
    };

    /**
		 * @function startComponentLoader
		 * @description add component level loader to html
		 * @member tipLoader
		 * @param {HTMLElement|String} [target] - element or selector to which loader is added
		 * @param {String} [size] - loader size
		 */
    this.startComponentLoader = function (target, size) {
      target = target || provider.target;
      var loader = $(provider.spinnerComponentContainerTemplate),
        container = loader.find('.tip-loading-container'),
        $target = angular.element(target);
      for (var i = 0; i < provider.countOfTicks; i++) {
        container.append(provider.tickTemplate);
      }
      loader.find('.tip-loading-container').addClass(size || provider.defaultComponentLoaderSize);
      $target.find('table').addClass('disabled');
      if ($target.selector !== '.k-grid-content-locked') {
        $target.append(loader);
      }
      if ($target.closest('.k-treelist').length > 0 && $target.find('tbody tr:first-child').length === 0) {
        $target.find('table').addClass('k-table-empty');
      }
    };

    /**
		 * @function stopComponentLoader
		 * @description remove component level loader from html
		 * @member tipLoader
		 * @param {HTMLElement|String} [target] - element or selector from which loader is removed
		 */
    this.stopComponentLoader = function (target) {
      target = target || provider.target;
      var $target = angular.element(target);
      $target.find('table').removeClass('disabled');
      $target.removeClass('k-grid-min-height').find(provider.spinnerComponentClass).remove();
      if ($target.closest('.k-treelist').length > 0) {
        $target.find('table').removeClass('k-table-empty');
      }
    };

    this.$get = [function () {
      return {
        setCustomLoaderTitle: provider.setCustomLoaderTitle,
        setDefaultComponentLoaderSize: provider.setDefaultComponentLoaderSize,
        start: provider.start,
        startComponentLoader: provider.startComponentLoader,
        stop: provider.stop,
        stopComponentLoader: provider.stopComponentLoader
      };
    }];
  });

'use strict';

/**
 * @module tipui.core.templates
 * @description Handles all concatenated tipui templates
 * @member tipui.core
 * @namespace tipui.core.templates
 */

angular.module('tipui.core.templates', []);

'use strict';

/**
 * @module tipui.core.config
 * @description Provider to access TipUI configuration
 * @member tipui.core
 * @namespace tipui.core.config
 */

angular.module('tipui.core.config', ['tipui.core.config.constant']);

(function () {
  'use strict';

  /**
	 * @constant tipuiConfigConstant
	 * @description Constant used by tipuiConfigProvider
	 * @member tipui.core.config
	 * @namespace tipui.core.config.constant
	 */

  angular.module('tipui.core.config.constant', [])
    .constant('tipuiConfigConstant',
      {
        TIPCORE_PRESETS_ENDPOINT: null,
        CURRENT_MODULE_TITLE: null,
        SHOW_TIP_VERSIONS: false,

        CONSTANTS: {
          ERRORS: {
            SDS: {
              CLIENT_ERROR: 'CLIENT_ERROR',
              ENTITY_ERROR: 'ENTITY_ERROR',
              BATCH_ENTITY_ERROR: 'BATCH_ENTITY_ERROR',
              JX_COUNTRY_ERROR: 'JX_COUNTRY_ERROR'
            },
            ANA: {
              SEND_EMAIL_INVITE_ERROR: 'SEND_EMAIL_INVITE_ERROR',
              SEND_PASSWORD_RESET_ERROR: 'SEND_PASSWORD_RESET_ERROR',
              DELOITE_USER_ERROR: 'DELOITE_USER_ERROR',
              NON_DELOITE_USER_ERROR: 'NON_DELOITE_USER_ERROR'
            },
            GENERAL_ERROR: 'GENERAL_ERROR'
          },
          KEY_CODES: {
            ESC: 27,
            SPACE: 32,
            ENTER: 13,
            TAB: 9,
            BACKSPACE: 8,
            SHIFT: 16,
            CTRL: 17,
            ALT: 18,
            CAPSLOCK: 20,
            NUMLOCK: 144
          }
        },

        TIPUI_GRID_DEFAULTS: {
          COLUMN_MENU: false,
          COLUMN_WIDTH: 150,
          IS_COMPACT_VIEW: false,
          LEGACY_EXPORT: false,
          REORDERABLE: true,
          RESIZABLE: true,
          SCROLLABLE: true,
          SEARCH_DEBOUNCE: 300,
          SORTABLE: true,
          TIP_TOOLTIP_HEADER: false,
          PAGEABLE: {
            messages: { empty: 'No matching records were found.' },
            pageSize: 10,
            pageSizes: [ 10, 20, 30 ],
            refresh: false
          },
          TOOLBAR_BUTTONS: {
            addRow: false,
            checkAll: false,
            columnManager: true,
            editableMode: false,
            exportManager: true,
            filterFavorites: false,
            lockAll: false,
            mostRecent: true,
            presetsManager: true,
            refresh: true,
            treeView: false
          },
          FILTERABLE: {
            extra: false
          },
          EXPORT: {
            ALLOWED: true,
            RECORD_SIZE: 0,
            IS_ALL_PAGES_EXPORTED: true,
            PDF_RECORD_LIMIT: 300,
            EXCEL_RECORD_LIMIT: 5000
          },
          MANAGERS: {
            CUSTOM_PRESET_COUNT: 15,
            ITEMS_PER_COLUMN: 12,
            ITEMS_PER_GROUP_ROW: 5,
            PRESET_NAME_MIN_LENGTH: 3,
            SYSTEM_PRESET_COUNT: 5
          },
          TIP_TOOLTIP: {
            tooltipDelay: 1000,
            isWhite: false
          }
        },

        TIP_COLUMN_TYPES: {
          NUMBER: 'Number',
          STRING: 'String',
          CURRENCY: {
            ALL: { code: 'ALL', symbol: 'Lek' },
            AFN: { code: 'AFN', symbol: '؋' },
            ARS: { code: 'ARS', symbol: '$' },
            AWG: { code: 'AWG', symbol: 'ƒ' },
            AUD: { code: 'AUD', symbol: '$' },
            AZN: { code: 'AZN', symbol: 'ман' },
            BSD: { code: 'BSD', symbol: '$' },
            BBD: { code: 'BBD', symbol: '$' },
            BYR: { code: 'BYR', symbol: 'p.' },
            BZD: { code: 'BZD', symbol: 'BZ$' },
            BMD: { code: 'BMD', symbol: '$' },
            BOB: { code: 'BOB', symbol: '$b' },
            BAM: { code: 'BAM', symbol: 'KM' },
            BWP: { code: 'BWP', symbol: 'P' },
            BGN: { code: 'BGN', symbol: 'лв' },
            BRL: { code: 'BRL', symbol: 'R$' },
            BND: { code: 'BND', symbol: '$' },
            KHR: { code: 'KHR', symbol: '៛' },
            CAD: { code: 'CAD', symbol: '$' },
            KYD: { code: 'KYD', symbol: '$' },
            CLP: { code: 'CLP', symbol: '$' },
            CNY: { code: 'CNY', symbol: '¥' },
            COP: { code: 'COP', symbol: '$' },
            CRC: { code: 'CRC', symbol: '₡' },
            HRK: { code: 'HRK', symbol: 'kn' },
            CUP: { code: 'CUP', symbol: '₱' },
            CZK: { code: 'CZK', symbol: 'Kč' },
            DKK: { code: 'DKK', symbol: 'kr' },
            DOP: { code: 'DOP', symbol: 'RD$' },
            XCD: { code: 'XCD', symbol: '$' },
            EGP: { code: 'EGP', symbol: '£' },
            SVC: { code: 'SVC', symbol: '$' },
            EUR: { code: 'EUR', symbol: '€' },
            FKP: { code: 'FKP', symbol: '£' },
            FJD: { code: 'FJD', symbol: '$' },
            GHS: { code: 'GHS', symbol: '¢' },
            GIP: { code: 'GIP', symbol: '£' },
            GTQ: { code: 'GTQ', symbol: 'Q' },
            GGP: { code: 'GGP', symbol: '£' },
            GYD: { code: 'GYD', symbol: '$' },
            HNL: { code: 'HNL', symbol: 'L' },
            HKD: { code: 'HKD', symbol: '$' },
            HUF: { code: 'HUF', symbol: 'Ft' },
            ISK: { code: 'ISK', symbol: 'kr' },
            INR: { code: 'INR', symbol: '' },
            IDR: { code: 'IDR', symbol: 'Rp' },
            IRR: { code: 'IRR', symbol: '﷼' },
            IMP: { code: 'IMP', symbol: '£' },
            ILS: { code: 'ILS', symbol: '₪' },
            JMD: { code: 'JMD', symbol: 'J$' },
            JPY: { code: 'JPY', symbol: '¥' },
            JEP: { code: 'JEP', symbol: '£' },
            KZT: { code: 'KZT', symbol: 'лв' },
            KPW: { code: 'KPW', symbol: '₩' },
            KRW: { code: 'KRW', symbol: '₩' },
            KGS: { code: 'KGS', symbol: 'лв' },
            LAK: { code: 'LAK', symbol: '₭' },
            LBP: { code: 'LBP', symbol: '£' },
            LRD: { code: 'LRD', symbol: '$' },
            MKD: { code: 'MKD', symbol: 'ден' },
            MYR: { code: 'MYR', symbol: 'RM' },
            MUR: { code: 'MUR', symbol: '₨' },
            MXN: { code: 'MXN', symbol: '$' },
            MNT: { code: 'MNT', symbol: '₮' },
            MZN: { code: 'MZN', symbol: 'MT' },
            NAD: { code: 'NAD', symbol: '$' },
            NPR: { code: 'NPR', symbol: '₨' },
            ANG: { code: 'ANG', symbol: 'ƒ' },
            NZD: { code: 'NZD', symbol: '$' },
            NIO: { code: 'NIO', symbol: 'C$' },
            NGN: { code: 'NGN', symbol: '₦' },
            NOK: { code: 'NOK', symbol: 'kr' },
            OMR: { code: 'OMR', symbol: '﷼' },
            PKR: { code: 'PKR', symbol: '₨' },
            PAB: { code: 'PAB', symbol: 'B/.' },
            PYG: { code: 'PYG', symbol: 'Gs' },
            PEN: { code: 'PEN', symbol: 'S/.' },
            PHP: { code: 'PHP', symbol: '₱' },
            PLN: { code: 'PLN', symbol: 'zł' },
            QAR: { code: 'QAR', symbol: '﷼' },
            RON: { code: 'RON', symbol: 'lei' },
            RUB: { code: 'RUB', symbol: 'руб' },
            SHP: { code: 'SHP', symbol: '£' },
            SAR: { code: 'SAR', symbol: '﷼' },
            RSD: { code: 'RSD', symbol: 'Дин.' },
            SCR: { code: 'SCR', symbol: '₨' },
            SGD: { code: 'SGD', symbol: '$' },
            SBD: { code: 'SBD', symbol: '$' },
            SOS: { code: 'SOS', symbol: 'S' },
            ZAR: { code: 'ZAR', symbol: 'R' },
            LKR: { code: 'LKR', symbol: '₨' },
            SEK: { code: 'SEK', symbol: 'kr' },
            CHF: { code: 'CHF', symbol: 'CHF' },
            SRD: { code: 'SRD', symbol: '$' },
            SYP: { code: 'SYP', symbol: '£' },
            TWD: { code: 'TWD', symbol: 'NT$' },
            THB: { code: 'THB', symbol: '฿' },
            TTD: { code: 'TTD', symbol: 'TT$' },
            TRY: { code: 'TRY', symbol: '' },
            TVD: { code: 'TVD', symbol: '$' },
            UAH: { code: 'UAH', symbol: '₴' },
            GBP: { code: 'GBP', symbol: '£' },
            USD: { code: 'USD', symbol: '$' },
            UYU: { code: 'UYU', symbol: '$U' },
            UZS: { code: 'UZS', symbol: 'лв' },
            VEF: { code: 'VEF', symbol: 'Bs' },
            VND: { code: 'VND', symbol: '₫' },
            YER: { code: 'YER', symbol: '﷼' },
            ZWD: { code: 'ZWD', symbol: 'Z$' }
          }
        }
      });
})();

(function () {
  'use strict';

  /**
* @class tipuiConfigProvider
* @description Provider to access TipUI configuration
* @member tipui.core
* @namespace tipui.core.config
*/

  angular.module('tipui.core.config')
    .provider('tipuiConfig',
      [
        'tipuiConfigConstant', function (tipuiConfigConstant) {
          /**
* @description Required endpoint for presets service to load and store presets
* @param {String} - param
*/
          this.setTipCorePresetsEndpoint = function (param) {
            tipuiConfigConstant.TIPCORE_PRESETS_ENDPOINT = param;
          };

          /**
* @description Module information for loading/storing presets and quick links navigation
* @param {Object} options - JSON object, format:
*      {
*          id: '00000000-0000-0000-0000-000000000000',
*          title: 'DEMO'
*      }
*/
          this.setCurrentModule = function (options) {
            tipuiConfigConstant.CURRENT_MODULE = options;
          };

          /**
* @description Indicator to display/hide TipUI version directive
* @param {Boolean} - param
*/
          this.setShowTipPackagesVersion = function (param) {
            tipuiConfigConstant.SHOW_TIP_VERSIONS = param;
          };

          /**
* @description
* @param {Object} options - JSON object, format:
*      {
*          refresh: false,
*          pageSizes: [10, 20, 30],
*          pageSize: 10,
*          messages: {
*              empty: 'No matching records were found.'
*          }
*      }
*/
          this.setGridPageable = function (options) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.PAGEABLE = options;
          };

          /**
* @description Grid toolbar button default parameters
* @param {Object} options - JSON object, format:
*      {
*          treeView: false,
*          filterFavorites: false,
*          lockAll: false,
*          mostRecent: true,
*          checkAll: false,
*          columnManager: true,
*          editableMode: false,
*          presetsManager: true,
*          exportManager: true,
*          refresh: true,
*          addRow: false
*      }
*/
          this.setGridDefaultsToolbarButtons = function (options) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TOOLBAR_BUTTONS = options;
          };

          /**
* @description Grid column menu default
* @param {Boolean} - param
*/
          this.setGridColumnMenu = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.COLUMN_MENU = param;
          };

          /**
* @description Grid sortable parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsSortable = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SORTABLE = param;
          };

          /**
* @description Grid scrollable parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsScrollable = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SCROLLABLE = param;
          };

          /**
* @description Grid filterable parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsFilterable = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.FILTERABLE = param;
          };

          /**
* @description Grid resizable parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsResizable = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.RESIZABLE = param;
          };

          /**
* @description Grid reorderable parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsReorderable = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.REORDERABLE = param;
          };

          /**
* @description Grid tooltip header parameter default
* @param {Boolean} - param
*/
          this.setGridDefaultsTooltipHeader = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TIP_TOOLTIP_HEADER = param;
          };

          /**
* @description Grid export legacy mode default
* @param {Boolean} - param
*/
          this.setGridDefaultsLegacyExport = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.LEGACY_EXPORT = param;
          };

          /**
* @description Grid export parameters default
* @param {Object} options - JSON object, format:
*      {
*          ALLOWED: true,
*          RECORD_SIZE: 0,
*          IS_ALL_PAGES_EXPORTED: true,
*          PDF_RECORD_LIMIT: 300,
*          EXCEL_RECORD_LIMIT: 1000
*      }
*/
          this.setGridDefaultsExport = function (options) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.EXPORT = options;
          };

          /**
* @description Grid preset manager default parameters
* @param {Object} options - JSON object, format:
*      {
*          CUSTOM_PRESET_COUNT: 15, // maximum number of custom presets
*          ITEMS_PER_COLUMN: 12, // maximum number of items  in column of column manager
*          ITEMS_PER_GROUP_ROW: 5, // maximum number of items in group row in column manager
*          PRESET_NAME_MIN_LENGTH: 3,
*          SYSTEM_PRESET_COUNT: 5 // maximum number of system presets
*      }
*/
          this.setGridDefaultsManagers = function (options) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.MANAGERS = options;
          };

          /**
* @description
* @param {Object} options - JSON object, format:
*      {
*          tooltipDelay: 1000
*          isWhite: false
*      }
*/
          this.setGridDefaultsTooltip = function (options) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TIP_TOOLTIP = options;
          };

          /**
* @description Grid default column width parameter
*							used when column width not specified
* @param {Boolean} - param
*/
          this.setGridDefaultsColumnWidth = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.COLUMN_WIDTH = param;
          };

          /**
* @description Grid default Search debounce (delay)
*							used when Grid Search is activated
* @param {Number} - param
*/

          this.setGridDefaultsSearchDebounce = function (param) {
            tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SEARCH_DEBOUNCE = param;
          };

          this.setOdataGUIDFilterProperties = function (param) {
            tipuiConfigConstant.ODATA_FILTER_GUID_PROPERTIES = param;
          };

          this.$get = [
            'tipuiConfigConstant',
            function (tipuiConfigConstant) {
              return {
                get tipCorePresetsEndpoint () { return tipuiConfigConstant.TIPCORE_PRESETS_ENDPOINT; },
                get currentModule () { return tipuiConfigConstant.CURRENT_MODULE; },
                get showTipPackagesVersion () { return tipuiConfigConstant.SHOW_TIP_VERSIONS; },
                get odataGUIDFilterProperties () { return tipuiConfigConstant.ODATA_FILTER_GUID_PROPERTIES; },
                // Error constants
                get sdsErrors () { return tipuiConfigConstant.CONSTANTS.ERRORS.SDS; },
                get anaErrors () { return tipuiConfigConstant.CONSTANTS.ERRORS.ANA; },
                get generalError () { return tipuiConfigConstant.CONSTANTS.ERRORS.GENERAL_ERROR; },
                // Key codes
                get keyCodes () { return tipuiConfigConstant.CONSTANTS.KEY_CODES; },
                // Grid and Treelist defaults
                get gridDefaultsColumnMenu () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.COLUMN_MENU; },
                get gridDefaultsColumnWidth () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.COLUMN_WIDTH; },
                get gridDefaultsExport () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.EXPORT; },
                get gridDefaultsFilterable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.FILTERABLE; },
                get gridDefaultsLegacyExport () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.LEGACY_EXPORT; },
                get gridDefaultsManagers () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.MANAGERS; },
                get gridDefaultsPageable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.PAGEABLE; },
                get gridDefaultsReorderable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.REORDERABLE; },
                get gridDefaultsResizable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.RESIZABLE; },
                get gridDefaultsScrollable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SCROLLABLE; },
                get gridDefaultsSortable () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SORTABLE; },
                get gridDefaultsSearchDebounce () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.SEARCH_DEBOUNCE; },
                get gridDefaultsToolbarButtons () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TOOLBAR_BUTTONS; },
                get gridDefaultsTooltip () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TIP_TOOLTIP; },
                get gridDefaultsTooltipHeader () { return tipuiConfigConstant.TIPUI_GRID_DEFAULTS.TIP_TOOLTIP_HEADER; },
                // Grid column types
                get gridColumnTypeCurrency () { return tipuiConfigConstant.TIP_COLUMN_TYPES.CURRENCY; },
                // gridColumnTypeNumber and gridColumnTypeString are TipUI privat methods not exposed/documented for external developers
                get gridColumnTypeNumber () { return tipuiConfigConstant.TIP_COLUMN_TYPES.NUMBER; },
                get gridColumnTypeString () { return tipuiConfigConstant.TIP_COLUMN_TYPES.STRING; }
              };
            }
          ];
        }
      ]);
/*
*tipuiConfigProvider ends
Do not delete this comment. It is used for extracting tipuiConfigProvider from tipui.dev.js at UIReference project: https://ui-qa.taxtip.deloittehosting.com/ref/resources/tip-integration
*/
})();

'use strict';

/**
 * @module tipui.core.ui-messaging
 * @description In-memory message bus component
 * @member tipui.core
 * @namespace tipui.core.ui-messaging
 */

angular.module('tipui.core.ui-messaging', []).run(function () {

  /* $rootScope.$on('$stateChangeStart', function (event, toState, toParams, fromState, fromParams) {
		angular.forEach(tipMessageBus.subscriptions, function (sub, index, subscriptions) {
			sub.unsubscribe();
		});
		tipMessageBus.subscriptions = [];
	}); */
});

'use strict';
/**
 * @class tipMessageBus
 * @description Service for handling ui-messaging
 * @member tipui.core.services
 * @namespace tipui.core.services.ui-messaging
 */

angular.module('tipui.core.ui-messaging').service('tipMessageBus', ['$rootScope', function ($rootScope) {
  var service = {};
  var chanels = [];
  var handler = null;
  service.subscribe = function (observer) {
    if (observer.chanel === undefined) {
      $rootScope.$on(observer.topic, observer.callback);
    } else if (chanels[observer.chanel] === undefined) {
      chanels[observer.chanel] = $rootScope.$new(true);
      handler = chanels[observer.chanel].$on(observer.topic, observer.callback);
      chanels[observer.chanel].$on('$destroy', handler);
    } else {
      handler = chanels[observer.chanel].$on(observer.topic, observer.callback);
      chanels[observer.chanel].$on('$destroy', handler);
    }
  };

  service.publish = function (event) {
    if (event.chanel === undefined || chanels[event.chanel] === undefined) {
      $rootScope.$emit(event.topic, event.data);
    } else {
      chanels[event.chanel].$broadcast(event.topic, event.data);
    }
  };
  return service;
}]);

angular.module('tipui.core.version', [])
  .constant('TIPUI_VERSION', '3.0.99237-beta')
  .run(['TIPUI_VERSION', function (TIPUI_VERSION) {
    if (!window.tip) window.tip = {};
    window.tip.ui = {version: TIPUI_VERSION};
  }]);

'use strict';

/**
 * @module tipui.core.utility
 * @description Utility module for storing application wide sharable utility functions and services
 * @member tipui.core
 * @namespace tipui.core.utility
 */

angular.module('tipui.core.utility', []);

'use strict';

/**
 * @class tipUtility
 * @description
 * @member tipui.core
 * @namespace tipui.core.utility
 */

angular.module('tipui.core.utility').service('tipUtility', [function () {
  var service = {};

  /**
     * @function ODataV4GUIDFormatFix
     * @description
     * @member tipUtility
     * @param {String} guid - User GUID
     * @return {Promise} - Promise which resolves user profile data
     */

  service.ODataV4GUIDFormatFix = function (data, type) {
    // This is needed for Kendo grid's filters when using OData v4.
    // Call the default OData V4 parameterMap.
    var result = kendo.data.transports['odata-v4'].parameterMap(data, type);
    if (angular.isDefined(result) && result.$filter) {
      // Remove the single quotation marks around the GUID (OData v4).
      result.$filter = result.$filter.replace(/('[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}')/ig, function (x) {
        return x.substring(1, x.length - 1);
      });
    }
    if (type === 'destroy') {
      // send the destroyed data items as the "models" service parameter encoded in JSON
      return data.Id;
    }
    return result;
  };

  return service;
}]);

'use strict';

/**
 * @module tipui.core.dirty-check
 * @description Dirty check module of component for forms
 * @member tipui.core
 * @namespace tipui.core.dirty-check
 */
angular.module('tipui.core.dirty-check', []);

'use strict';

/**
 * @class DirtyCheckModalCtrl
 * @classdesc Dirty check modal controller
 * @memberof tipui.core
 * @namespace tipui.core.dirty-check
 */
angular.module('tipui.core.dirty-check')
  .controller('DirtyCheckModalCtrl', function ($scope, $uibModalInstance, data) {
    $scope.data = data;

    $scope.close = function () {
      $uibModalInstance.dismiss('cancel');
    };

    $scope.continue = function () {
      $uibModalInstance.close(true);
    };
  });

'use strict';

/**
 * @class tipDirtyCheck
 * @description Dirty check component
 * @member tipui.core
 * @namespace tipui.core.dirty-check
 */
angular.module('tipui.core.dirty-check').directive('tipDirtyCheck', ['tipDirtyCheckService', function (tipDirtyCheckService) {
  return {
    restrict: 'A',
    scope: {
      tipDirtyCheck: '=',
      tipDirtyCheckOptions: '='
    },
    require: '^form',
    link: function (scope, formElement, attrs, formCtrl) {
      scope.tipDirtyCheck = {
        options: scope.tipDirtyCheckOptions,
        ctrl: formCtrl,
        setPristine: function () {
          formCtrl.$setPristine();
        },
        setDirty: function () {
          formCtrl.$setDirty();
        }
      };

      tipDirtyCheckService.addForm(scope.tipDirtyCheck);

      formElement.bind('submit', function () {
        scope.$apply(function () {
          formCtrl.$setPristine();
        });
      });

      formElement.bind('reset', function (event) {
        event.preventDefault();
        scope.$apply(function () {
          formCtrl.$setPristine();
        });
      });

      scope.$parent.$on('kendoRendered', function () {
        function handleInput () {
          scope.$apply(function () {
            formCtrl.$setDirty();
          });
        }
        var kendoEditors = formElement.find('[kendo-editor]');
        if (kendoEditors.length) {
          kendoEditors.each(function () {
            $($(this).getKendoEditor().document.body).on('input keyup', handleInput);
          });
        }
      });

      scope.$on('$destroy', function () {
        tipDirtyCheckService.removeForm(scope.tipDirtyCheck);
      });
    }
  };
}]);

'use strict';

/**
 * @class tipDirtyCheckService
 * @description Dirty check service for register and manipulate forms
 * @member tipui.core
 * @namespace tipui.core.dirty-check
 */
angular.module('tipui.core.dirty-check').service('tipDirtyCheckService', ['$rootScope', '$state', '$uibModal', '$window', function ($rootScope, $state, $uibModal, $window) {
  var service = this,
    registeredForms = [],
    registeredGrids = {},
    // cacheState = null,
    defaultMessage = 'The changes you have made may not be saved. Are you sure you want to continue without saving?',
    defaultSavingProcessMessage = 'Data saving is in progress. You can loose your data. Would you like to proceed?',
    customMessage = '',
    defaultTitle = 'Warning',
    customTitle = '',
    isGridSavingProcess = false;

  /**
	 * @function addForm
	 * @description register form in service
	 * @member tipDirtyCheckService
	 * @param {Object} form - object that represents form
	 */
  service.addForm = function (form) {
    if (registeredForms.indexOf(form) === -1) {
      registeredForms.push(form);
    }
  };

  /**
	 * @function removeForm
	 * @description unregister form in service
	 * @member tipDirtyCheckService
	 * @param {Object} form - object that represents form
	 */
  service.removeForm = function (form) {
    var index = registeredForms.indexOf(form);
    if (index > -1) {
      registeredForms.splice(index, 1);
    }
  };

  /**
	 * @function addGrid
	 * @description register grid in service
	 * @member tipDirtyCheckService
	 * @param {Object} grid - object that represents grid
	 */
  service.addGrid = function (id, grid) {
    registeredGrids[id] = grid;
  };

  /**
	 * @function removeGrid
	 * @description unregister grid in service
	 * @member tipDirtyCheckService
	 * @param {Object} grid - object that represents grid
	 */
  service.removeGrid = function (id) {
    if (registeredGrids[id]) {
      delete registeredGrids[id];
    }
  };

  /**
	 * @function isRegisteredFormsDirty
	 * @description check each registered form on dirty state
	 * @member tipDirtyCheckService
	 * @returns {boolean} - returns true, if one of registered forms is dirty
	 */
  service.isRegisteredFormsDirty = function () {
    return registeredForms.filter(function (form) {
      return service.isFormDirty(form);
    }).length > 0;
  };

  /**
	 * @function isFormDirty
	 * @description check, if specified form is dirty
	 * @member tipDirtyCheckService
	 * @param {Object} form - object that represents form
	 * @returns {boolean} - returns true, if form is dirty
	 */
  service.isFormDirty = function (form) {
    return form.ctrl.$dirty;
  };

  /**
	 * @function setPristineToRegisteredForms
	 * @description set pristine to all registered forms
	 * @member tipDirtyCheckService
	 */
  service.setPristineToRegisteredForms = function () {
    angular.forEach(registeredForms, function (form) {
      form.ctrl.$setPristine();
    });
  };

  /**
	 * @function setPristineToRegisteredGrids
	 * @description set pristine to all registered grids
	 * @member tipDirtyCheckService
	 */
  service.setPristineToRegisteredGrids = function () {
    for (var property in registeredGrids) {
      if (registeredGrids.hasOwnProperty(property)) {
        registeredGrids[property].dataSource.cancelChanges();
      }
    }
  };

  /**
	 * @function setMessage
	 * @description set custom message for dirty check modal
	 * @member tipDirtyCheckService
	 * @param {String} message - custom message for dirty check modal
	 */
  service.setMessage = function (message) {
    customMessage = message;
  };

  /**
	 * @function setTitle
	 * @description set custom title for dirty check modal
	 * @member tipDirtyCheckService
	 * @param {String} title - custom title for dirty check modal
	 */
  service.setTitle = function (title) {
    customTitle = title;
  };

  /**
	 * @function isRegisteredGridsDirty
	 * @description check each registered grids on dirty state
	 * @member tipDirtyCheckService
	 * @returns {boolean} - returns true, if one of registered grids is dirty
	 */
  service.isRegisteredGridsDirty = function () {
    isGridSavingProcess = false;

    for (var property in registeredGrids) {
      if (registeredGrids.hasOwnProperty(property)) {
        if (registeredGrids[property].dataSource.hasChanges() || registeredGrids[property].editable && !registeredGrids[property].editable.validatable.validate()) {
          if (registeredGrids[property].dataSource.isSavingProcess) {
            isGridSavingProcess = true;
          }
          return true;
        }
      }
    }
    return false;
  };

  $rootScope.$on('$stateChangeStart', function (e, toState, toParams) {
    var cacheState = { toState: toState, toParams: toParams };
    if (service.isRegisteredFormsDirty()) {
      confirmStateChanging(e, cacheState, service.setPristineToRegisteredForms, customMessage);
    } else if (service.isRegisteredGridsDirty()) {
      var confirmMessage = isGridSavingProcess ? getGridSavingProcessCustomMessage() : getFirstDirtyFormMessage();
      confirmStateChanging(e, cacheState, service.setPristineToRegisteredGrids, confirmMessage);
    } else {
      triggerRouteChangeCallback(e);
    }
  });

  /**
	 * Works in IE.
	 * Chrome have decided to remove the ability to set a custom message in the onbeforeunload dialog
	 */
  $window.onbeforeunload = function (e) {
    blurAll();
    if (service.isRegisteredFormsDirty()) {
      e.returnValue = customMessage || defaultMessage;
      return e.returnValue;
    } else if (service.isRegisteredGridsDirty()) {
      e.returnValue = isGridSavingProcess ? getGridSavingProcessCustomMessage() : getFirstDirtyFormMessage();
      return e.returnValue;
    }
  };

  /**
	 * @function confirmStateChanging
	 * @description confirm state changing
	 * @member tipDirtyCheckService
	 */

  function confirmStateChanging (e, cacheState, setPristineAction, confirmMessage) {
    e.preventDefault();

    showStateChangeConfirmMessage(confirmMessage).result.then(function (result) {
      if (result && cacheState) {
        setPristineAction();
        $state.go(cacheState.toState.name, cacheState.toParams);
      }
    });
  }

  /**
	 * @function showStateChangeConfirmMessage
	 * @description show modal dialog
	 * @member tipDirtyCheckService
	 * @return {Object} - modal object
	 */
  function showStateChangeConfirmMessage (customMessage) {
    return $uibModal.open({
      templateUrl: 'components/tipui/core/dirty-check.component/tip-dirty-check-modal.html',
      controller: 'DirtyCheckModalCtrl',
      resolve: {
        data: function () {
          return {
            message: customMessage || defaultMessage,
            title: customTitle || defaultTitle
          };
        }
      }
    });
  }

  /**
	 * @function triggerRouteChangeCallback
	 * @description trigger route change callback for each registered form
	 * @member tipDirtyCheckService
	 */
  function triggerRouteChangeCallback (e) {
    angular.forEach(registeredForms, function (form) {
      if (form.options && form.options.routeChangeCallback) {
        form.options.routeChangeCallback(e);
      }
    });
  }

  /**
	 * @function blurAll
	 * @description Unfocus controls
	 * @member tipDirtyCheckService
	 */
  function blurAll () {
    var tmp = document.createElement('input');
    document.body.insertBefore(tmp, document.body.childNodes[0]);
    tmp.focus();
    document.body.removeChild(tmp);
  }

  /**
	 * @function getFirstDirtyFormMessage
	 * @description Find and return first dirty grid custom message
	 * @member tipDirtyCheckService
	 * @returns {String} - message for dirty check modal
	 */
  function getFirstDirtyFormMessage () {
    return getCustomMessage('hasChanges', 'message', defaultMessage);
  }

  /**
	 * @function getGridSavingProcessMessage
	 * @description Find and return custom message for the process of saving
	 * @member tipDirtyCheckService
	 * @returns {String} - message for the process of saving for dirty check modal
	 */
  function getGridSavingProcessCustomMessage () {
    return getCustomMessage('isSavingProcess', 'savingProcessMessage', defaultSavingProcessMessage);
  }

  /**
	 * @function getCustomMessage
	 * @description Find and return message for modal depending on checkProperty of grid
	 * @member tipDirtyCheckService
	 * @returns {String} - message for dirty check modal
	 */

  function getCustomMessage (checkProperty, customMessage, defaultMessage) {
    var resultMessage, isMessageNeeded;

    angular.forEach(registeredGrids, function (grid) {
      isMessageNeeded = angular.isFunction(grid.dataSource[checkProperty]) ? grid.dataSource[checkProperty]() : grid.dataSource[checkProperty];

      if (isMessageNeeded && !resultMessage) {
        resultMessage = grid.options.dirtyCheck[customMessage];
      }
    });
    return resultMessage || defaultMessage;
  }
}]);

'use strict';

angular.module('tipui.core.grid')
    .directive('tipGrid', function () {
        return {
            restrict: 'E',
            templateUrl: 'components/tipui/core/grid/templates/tip-grid.html',
            scope: {
                gridDataSource: '=',
                options: '=',
                presets: '=',
                widgetId: '@',
                detailsTmplPath: '@?',
                detailsGridOptions: '=?',
                selectedRows: '=?',
                mostRecentService: '=?'
            },
            controller: function ($scope, $rootScope, $timeout, tipInitTaggableFilter, tipGridTooltip, tipNotification, tipGridCollection, tipSelectionManagement,
                                  tipPresetsCollection, tipuiConfig, tipLoader, tipDirtyCheckService, tipMessageBus, tipGridResize, tipGridCommon) {
                if (angular.isUndefined($scope.options) || angular.isUndefined($scope.options.columns) || angular.isUndefined($scope.widgetId)) {
                    return false;
                }
                /*
                                     setup base grid options
                              */
                $scope.options = angular.isDefined($scope.options) ? $scope.options : {};
                $scope.options.columnMenu = tipuiConfig.gridDefaultsColumnMenu; // columnMenu should be always hidden
                $scope.options.filterable = angular.isDefined($scope.options.filterable) ? $scope.options.filterable : tipuiConfig.gridDefaultsFilterable;
                $scope.options.fullSearchDebounce = $scope.options.fullSearchDebounce || tipuiConfig.gridDefaultsSearchDebounce;
                $scope.options.legacyExport = angular.isDefined($scope.options.legacyExport) ? $scope.options.legacyExport : tipuiConfig.gridDefaultsLegacyExport;
                $scope.options.pageable = angular.isDefined($scope.options.pageable) ? $scope.options.pageable : tipuiConfig.gridDefaultsPageable;
                $scope.options.reorderable = angular.isDefined($scope.options.reorderable) ? $scope.options.reorderable : tipuiConfig.gridDefaultsReorderable;
                $scope.options.resizable = angular.isDefined($scope.options.resizable) ? $scope.options.resizable : tipuiConfig.gridDefaultsResizable;
                $scope.options.scrollable = angular.isDefined($scope.options.scrollable) ? $scope.options.scrollable : tipuiConfig.gridDefaultsScrollable;
                $scope.options.sortable = angular.isDefined($scope.options.sortable) ? $scope.options.sortable : tipuiConfig.gridDefaultsSortable;
                $scope.options.tipActionColumnActive = angular.isDefined($scope.options.tipActionColumnActive) ? $scope.options.tipActionColumnActive : false;
                $scope.options.tipSaveButtonEnabled = angular.isDefined($scope.options.tipSaveButtonEnabled) ? $scope.options.tipSaveButtonEnabled : true;
                $scope.options.tipTooltip = angular.isDefined($scope.options.tipTooltip) ? $scope.options.tipTooltip : tipuiConfig.gridDefaultsTooltip;
                $scope.options.tipTooltipHeader = angular.isDefined($scope.options.tipTooltipHeader) ? $scope.options.tipTooltipHeader : tipuiConfig.gridDefaultsTooltipHeader;
                $scope.options.toolbarActions = angular.isDefined($scope.options.toolbarActions) ? $scope.options.toolbarActions : {};
                $scope.options.toolbarButtons = $scope.options.toolbarButtons || {};
                $scope.options.toolbarButtons = angular.merge(angular.copy(tipuiConfig.gridDefaultsToolbarButtons), $scope.options.toolbarButtons);
                $scope.options.exportToPdf = $scope.options.exportToPdf || {
                    exportAllRows: $scope.options.pdf && $scope.options.pdf.allPages,
                    multiPagesExport: $scope.options.pdf && $scope.options.pdf.multiPagesExport
                };
                $scope.options.excel = $scope.options.excel || {allPages: tipuiConfig.gridDefaultsExport.IS_ALL_PAGES_EXPORTED};
                $scope.options.spinnerOptions = angular.isDefined($scope.options.spinnerOptions) ? $scope.options.spinnerOptions : $scope.options.spinnerOptions = {
                    hideSpinner: false
                };

                $scope.editableMode = false;
                $scope.gridDataSource.isSavingProcess = false;

                if (angular.isDefined($scope.options.tipDetails) && $scope.options.tipDetails) {
                    angular.forEach($scope.options.toolbarButtons, function (value, key) {
                        $scope.options.toolbarButtons[key] = false;
                    });
                }
                // always should be hidden default 'refresh' button in footer
                if (angular.isDefined($scope.options) && angular.isDefined($scope.options.pageable) && $scope.options.pageable) {
                    if (typeof $scope.options.pageable === 'boolean') {
                        $scope.options.pageable = {};
                    }
                    $scope.options.pageable.refresh = false;
                }

                /*
                             */

                $scope.options.enableSaveButton = function (state) {
                    $scope.options.tipSaveButtonEnabled = state;
                };

                if (angular.isUndefined($rootScope.grid)) {
                    $rootScope.grid = [];
                }
                $scope.selectedRows = $scope.selectedRows || {};
                $scope.pager = {
                    page: 0
                };

                if (angular.isDefined($scope.options.batchActions)) {
                    $scope.$watch('selectedRows', function (newValue) {
                        $scope.showBatchManager = Object.keys(newValue).length > 1;
                    }, true);
                }

                function toggleSpinner(content, state) {
                    if (!$scope.options.spinnerOptions.hideSpinner) {
                        if (state === 'show') {
                            tipLoader.startComponentLoader(content);
                        } else if (state === 'hide') {
                            tipLoader.stopComponentLoader(content);
                        }
                    }
                }

                /*
                                     setup and add sub-table with details
                                     */
                if (angular.isDefined($scope.detailsGridOptions)) {
                    $scope.detailsExist = true;

                    $scope.onTabSelect = function (tabSelected) {
                        $scope.activeTab = tabSelected;
                    };
                } else {
                    $scope.detailsExist = false;
                }

                $scope.isDataBound = false;
                var originalDataBound = $scope.options.dataBound;

                $scope.options.dataBound = function () {
                    $scope.isDataBound = true;
                    if (this.wrapper) {
                        toggleSpinner(angular.element(this.wrapper[0]).find('.k-grid-content'), 'hide');
                        toggleSpinner(angular.element(this.wrapper[0]).find('.k-grid-content-locked'), 'hide');
                        processScrolls(this);
                    }
                    if (originalDataBound) {
                        originalDataBound.call(this, arguments);
                    }
                    initPager(this);

                    tipGridCommon.applyMinMaxHeights($scope.grid, $scope.options.tipMinHeight, $scope.options.tipMaxHeight);
                    tipGridResize.adjustColumnWidths($scope.grid);
                };

                var unwatchLoader;

                function addDataSourceBinding() {
                    $scope.gridDataSource.bind('requestStart', function (data) {
                        if (!data.sender._requestInProgress || data.sender.transport && data.sender.transport.data && data.sender.transport.data.length) {
                            return;
                        }
                        $scope.isDataBound = false;
                        if ($scope.grid && $scope.grid.wrapper) {
                            toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'show');
                            toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked'), 'show');
                        } else {
                            unwatchLoader = $scope.$watch('grid', function () {
                                if (!$scope.isDataBound && $scope.grid.wrapper) {
                                    toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'show');
                                    toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked'), 'show');
                                    unwatchLoader();
                                }
                            });
                        }
                    });

                    $scope.gridDataSource.bind('change', function (e) {
                        $scope.$broadcast('data-source-change');
                        /*
                                                     The Set Timeout is here because Kendo was overwriting our settings after completing the change.
                                                     Also Kendo doesn't provide an event that fires atfer the operation is finalized.
                                                     */
                        e.action !== 'itemchange' && setTimeout(tipGridResize.adjustColumnWidths($scope.grid)); // condition to prevent scroll jump in bulk edit mode when editing cell
                    });
                }

                addDataSourceBinding();

                /*
                                     create function for Export linked with current KENDO-GRID instance
                                     export used 'Excel' and 'PDF' formats
                                     */

                $scope.saveSubGrid = function (exportFormat, masterRowId) {
                    if (angular.isUndefined(masterRowId)) {
                        tipNotification.showToasterMessage('Mandatory parameter \'masterRowId\' wasn\'t sent for export sub-grid', 'danger');
                        return;
                    }
                    if (angular.isUndefined($scope.activeTab)) {
                        tipNotification.showToasterMessage('Mandatory logic for parameter \'activeTab\' not defined in details template for export sub-grid', 'danger');
                        return;
                    }

                    $scope.$parent.subKendoGridId = '#' + $scope.activeTab + '_' + masterRowId;
                    $scope.$parent.masterRowId = masterRowId;

                    var gridData = angular.element($scope.$parent.subKendoGridId).data('kendoGrid');
                    var filters = gridData.dataSource.filter();
                    var allData = gridData.dataSource.data();

                    // filtering data for all pages independently to grid dataSource
                    var query = new kendo.data.Query(allData);
                    var gridDataView = query.filter(filters).data;

                    var key;
                    // getting master data row
                    var masterGridDataView = $scope.gridDataSource.data();
                    var masterGrid = $scope.grid;
                    var masterDataCols;

                    switch (exportFormat) {

                        case 'Excel':

                            // Getting master grid expanded row data
                            var masterGridDataRow = [];
                            for (key in masterGridDataView) {
                                if (masterGridDataView[key][masterGrid.dataSource.options.schema.model.id] === masterRowId) {
                                    masterGridDataRow[0] = masterGridDataView[key];
                                }
                            }

                            // Trasforming expanded row data to kendo DataSource
                            masterGridDataRow = new kendo.data.DataSource({data: masterGridDataRow});
                            masterGridDataRow.read();

                            var columnsWithoutFooter = angular.copy($scope.grid.columns);

                            _.forEach(columnsWithoutFooter, function (column) {
                                delete column.footerTemplate;
                            });

                            var masterGridExporter = new kendo.ExcelExporter({
                                columns: columnsWithoutFooter,
                                dataSource: masterGridDataRow // dataSource with only expanded row
                            });

                            var masterGridExportRows = {};
                            var masterGridColumns = {};
                            masterGridExporter.workbook().then(function (e, i) {
                                masterGridExportRows = e.sheets[0].rows; // Master grid header and expanded row
                                masterGridColumns = e.sheets[0].columns; // Columns width array
                            });

                            var subGridExporter = new kendo.ExcelExporter({
                                columns: angular.element($scope.$parent.subKendoGridId).data('kendoGrid').columns,
                                dataSource: angular.element($scope.$parent.subKendoGridId).data('kendoGrid').dataSource
                            });

                            subGridExporter.workbook().then(function (e, i) {
                                var frozenRowsCounter = 0;
                                e.sheets[0].rows = _.concat(masterGridExportRows, e.sheets[0].rows); // Adding master grid rows on top of subgrid
                                _.forEach(e.sheets[0].rows, function (row) {
                                    if (row.type === 'header') {
                                        frozenRowsCounter++;
                                    }
                                });
                                e.sheets[0].freezePane.rowSplit = frozenRowsCounter + 1; // frozen rows equal to type=header rows count + 1 master grid data row

                                // taking wider columns after compering master and sub grids columns.
                                for (var i = 0; i < (e.sheets[0].columns.length > masterGridColumns.length ? masterGridColumns.length : e.sheets[0].columns.length); i++) {
                                    if (e.sheets[0].columns[i].width > masterGridColumns[i].width) {
                                        masterGridColumns[i].width = e.sheets[0].columns[i].width;
                                    } else {
                                        e.sheets[0].columns[i].width = masterGridColumns[i].width;
                                    }
                                }

                                if (masterGridColumns.length > e.sheets[0].columns.length) { // Taking columns width array of grid which has more of them.
                                    e.sheets[0].columns = masterGridColumns;
                                }

                                var childColumns = angular.element($scope.$parent.subKendoGridId).data('kendoGrid').columns;
                                childColumns = childColumns.filter(function (item) {
                                    return !item.hidden;
                                });

                                var visibleColumns = $scope.grid.columns.filter(function (item) {
                                    return !item.hidden;
                                });

                                // Adding bold property to headers
                                for (var i = 0; i < e.sheets[0].rows[0].cells.length; i++) {
                                    e.sheets[0].rows[0].cells[i].bold = true;
                                }

                                for (var i = 0; i < e.sheets[0].rows[2].cells.length; i++) {
                                    e.sheets[0].rows[2].cells[i].bold = true;
                                }

                                // apply format for parent row
                                for (var i = 0; i < e.sheets[0].rows[1].cells.length; i++) {
                                    if (visibleColumns[i].excelFormat) {
                                        e.sheets[0].rows[1].cells[i].format = typeof visibleColumns[i].excelFormat === "function" ? visibleColumns[i].excelFormat(e, 1, i) : visibleColumns[i].excelFormat;
                                    }
                                }

                                // apply format for child rows
                                for (var i = 3; i < e.sheets[0].rows.length; i++) {
                                    for (var j = 0; j < e.sheets[0].rows[i].cells.length; j++) {
                                        if (childColumns[j].excelFormat) {
                                            e.sheets[0].rows[i].cells[j].format = typeof childColumns[j].excelFormat === "function" ? visibleColumns[j].excelFormat(e, i, j) : childColumns[j].excelFormat;
                                        }
                                    }
                                }

                                var exportableBook = new kendo.ooxml.Workbook(e);
                                kendo.saveAs({
                                    dataURI: exportableBook.toDataURL(),
                                    fileName: 'Details_Grid_Export.xlsx'
                                });
                            });

                            break;
                        case 'PDF':
                            tipLoader.start(null, null, 'Exporting...');
                            var colArrayBeforeExport = angular.copy($scope.grid.columns);

                            var fitColumns = function (parentColumn) {
                                var grid = $scope.grid;
                                var columns = $scope.grid.columns;
                                if (parentColumn && parentColumn.columns) {
                                    columns = parentColumn.columns;
                                }
                                columns.forEach(function (col) {
                                    if (col.columns) {
                                        return fitColumns(col);
                                    } else {
                                        if (col.locked === true) {
                                            col.locked = false;
                                            grid.autoFitColumn(col);
                                        } else {
                                            grid.autoFitColumn(col);
                                        }
                                    }
                                });
                            };
                            fitColumns();

                            // hide not exportable columns
                            var subGrid = $($scope.$parent.subKendoGridId).data('kendoGrid');
                            subGrid.columns.forEach(function (column) {
                                if (angular.isDefined(column.tipNoExport) && column.tipNoExport) {
                                    subGrid.hideColumn(column);
                                }
                            });

                            angular.element(document).find('body')
                                .append(angular.element('<div>', {
                                    id: 'tmp',
                                    class: 'grid ng-scope tmp-sub-grid-pdf-export'
                                }))
                                .find('#tmp').append(angular.element('<div>', {class: 'grid-content k-grid-header'}))
                                .find('.grid-content').append(angular.element('<div>', {class: 'k-widget'}));

                            var tmpGrid = angular.element('#tmp .k-widget');

                            var masterRow = angular.element($scope.$parent.subKendoGridId).parents('tr').prev().clone();

                            var masterHead = angular.element($scope.grid.wrapper).find('.k-grid-header:first').clone();
                            tmpGrid.append(angular.element('<div>', {class: 'k-grid-content k-grid-header'}))

                                .find('.k-grid-content').append('<table>')
                                .find('table').append('<tbody>');

                            var firstWidthVariable = $scope.grid.table.width() + 300;
                            var secondWidthVariable = masterRow.width();

                            // console.log('1. ------------------');
                            // console.log(masterHead[0].innerHTML);

                            var masterHeadArray = masterHead[0].innerHTML.split('<th ');
                            var masterRowArray = masterRow[0].innerHTML.split('<td ');

                            // console.log('2. ------------------');
                            // console.log(masterHeadArray);

                            var masterHeadResult = masterHeadArray[0];
                            var masterRowResult = masterRowArray[0];
                            masterDataCols = $scope.options.columns;
                            for (key in masterDataCols) {
                                if (!masterDataCols[key].tipNoExport) {
                                    masterHeadResult += '<th ' + masterHeadArray[parseInt(key) + 3];
                                    masterRowResult += '<td ' + masterRowArray[parseInt(key) + 3];
                                }
                            }

                            masterHead[0].innerHTML = masterHeadResult;
                            masterRow[0].innerHTML = masterRowResult;

                            masterHead.find('thead').appendTo(tmpGrid.find('table'));
                            masterRow.clone().appendTo(tmpGrid.find('.k-grid-content tbody'));

                            // hide unnecessary columns
                            // tmpGrid.find('th:has(input), #tmp td:has(input), #tmp th[data-groupable=false], #tmp td:has(tip-manager-row-action-menu), #tmp td:has(tip-manager-favorite)').hide();

                            tmpGrid.find('table td').css('background-color', '#fff');
                            tmpGrid.append(angular.element('<div>', {id: 'tmpGrid'}));
                            angular.element('#tmpGrid').css('margin-top', '5px');
                            angular.element('#tmpGrid').css('font-stretch', 'normal');

                            angular.element('#tmpGrid').kendoGrid({
                                dataSource: new kendo.data.DataSource({
                                    data: gridDataView,
                                    filter: $($scope.$parent.subKendoGridId).data('kendoGrid').dataSource.filter()
                                }),
                                columns: $($scope.$parent.subKendoGridId).data('kendoGrid').columns
                            });
                            var thirdWidthVariable = angular.element('#tmpGrid').width();
                            tmpGrid.find('colgroup').remove();
                            tmpGrid.css('width', Math.max(firstWidthVariable, secondWidthVariable, thirdWidthVariable) + 'px');
                            // getting expanded row
                            kendo.drawing.drawDOM(angular.element('#tmp'), {})
                                .then(function (masterData) {
                                    masterData.options.set('pdf', {multiPage: true});
                                    kendo.drawing.pdf.saveAs(masterData, 'Details_Grid_Export.pdf');
                                    angular.element('#tmp').remove();
                                    $scope.grid.columns = colArrayBeforeExport;
                                    $scope.grid.refresh();
                                    tipLoader.stop();
                                });
                            break;
                    }
                };

                /*
                                     column filter button click handler (used for Taggable columns filter)
                                     */
                var baseFilterMenuInit = $scope.options.filterMenuInit;

                $scope.options.filterMenuInit = function (e) {
                    var currentColumn = tipGridCommon.filterColumns($scope.grid.columns,
                        function (column) {
                            return (!column.hidden && column.field === e.field);
                        })[0];

                    /*
                                             check if click on taggabale columns then biuld custom tag-filter UI with custom logic
                                             */
                    if (currentColumn && currentColumn.tipTaggable) {
                        tipInitTaggableFilter.init.call(this, e, tipGridTooltip);
                    }

                    if (baseFilterMenuInit) {
                        baseFilterMenuInit.apply(this, arguments);
                    }

                    /*
                                             ** TODO: after upding kendo version need to replace with filterMenuOpen even
                                             */
                    e.container.data('kendoPopup').bind('open', function () {
                        var lastColumn = tipGridCommon.getLastVisibleColumn($scope.grid, $scope.grid.columns, false);

                        if (currentColumn === lastColumn) {
                            $(this.element).addClass('k-filter-menu-last');
                        }
                    });
                };

                // Use this fix only when .message.empty is being defined before hand
                if (angular.isDefined($scope.options.pageable) &&
                    angular.isDefined($scope.options.pageable.messages)) {
                    // Do not regenerate ID if usable component KendoUi has .message.empty already defined
                    if (angular.isUndefined($scope.options.pageable.messages.__message_empty_placeholder_id)) {
                        $scope.options.pageable.messages.__message_empty_placeholder_id = Math.floor(Math.random() * Math.pow(10, 12));
                    }

                    // Generate message empty txt placeholder
                    var messageEmptyTxtSpanId = 'k_pager_message_empty_placeholder_' + 0;
                    var messageEmptyTxtSpanVisibilitySwitch = messageEmptyTxtSpanId + '_visibility_switch';
                    var messageEmptyTxtControlSnippetId = messageEmptyTxtSpanId + '_control_snippet';

                    // Spice up .message.empty with some witchcraft >:]
                    var __displayMessageEmptyTextIfNecessary = function (spanId, switchName) {
                        var doDisplay = false;

                        if (typeof window[switchName] !== 'undefined' && window[switchName] === true) {
                            doDisplay = true;
                        }

                        // Switch message state from hidden to displayable
                        var targetSpan = document.getElementById(spanId);

                        // Maybe we should polling element waiter to make sure this element is defined,
                        // without that advanced check it could fail with those weird browsers
                        if (targetSpan !== null) {
                            if (doDisplay === true) {
                                targetSpan.style.display = 'block';
                            } else {
                                targetSpan.style.display = 'none';
                            }
                        }
                    };

                    // As KendoUI watches for $scope.options changes and rerenders, when $scope.options.pageable.messsage.empty
                    // changes, we must workaround this like so - by controlling .empty.message text visibility from a decoupled stance
                    var generateMessageEmptyHtml = function (text) {
                        return '<span style="display:none" id="' + messageEmptyTxtSpanId + '">' + text + '</span>' +
                            '<script type="text/javascript" id="' + messageEmptyTxtControlSnippetId + '">' +
                            '(' + __displayMessageEmptyTextIfNecessary.toString() + ')("' + messageEmptyTxtSpanId + '","' + messageEmptyTxtSpanVisibilitySwitch + '")' +
                            '</script>';
                    };

                    var updateMessageEmptyHtml = function (newMessage, oldMessage) {
                        if (angular.isUndefined(oldMessage)) {
                            oldMessage = '';
                        }
                        if (String(newMessage) !== String(oldMessage) && angular.isDefined(newMessage) &&
                            // Make sure we have only one modified custom snippet in message
                            String(newMessage).indexOf(messageEmptyTxtControlSnippetId) === -1) {
                            // Someone wants to update .message.empty.
                            // Lets allow them to do it, but modify their message a bit
                            $scope.options.pageable.messages.empty = generateMessageEmptyHtml(newMessage);
                        }
                    };

                    // Lets save already predefined setting for later use
                    if (angular.isDefined($scope.options.pageable.messages.empty)) {
                        updateMessageEmptyHtml($scope.options.pageable.messages.empty);
                    }

                    // Wait and then ...
                    /* $scope.$on('kendoWidgetCreated', function (event) {

                                             }); */

                    $scope.$watch(
                        function ($scope) {
                            return $scope.options.pageable.messages.empty;
                        },
                        updateMessageEmptyHtml
                    );

                    // Hide this message, when someone asked tipui to perform search
                    $rootScope.$on('tipui.search.performed', function () {
                        // Hide it for a while
                        window[messageEmptyTxtSpanVisibilitySwitch] = false;

                        // Apply visibility change
                        __displayMessageEmptyTextIfNecessary(messageEmptyTxtSpanId, messageEmptyTxtSpanVisibilitySwitch);
                    });
                }

                // TODO we should handle absent mandatory parameters
                if (angular.isDefined($scope.gridDataSource)) {
                    $scope.gridDataSource.pageSize = angular.isUndefined($scope.gridDataSource.pageSize) ? 30 : $scope.gridDataSource.pageSize;
                }

                /*
                                     update not customized columns settings
                                     setup predefined field settings for specially marked columns
                                     */
                $scope.favoriteColumnPresent = false;
                $scope.executors = {};

                function applyColumnSettings(column, index) {
                    // Start: Numbers align right functionality
                    var columnModel = $scope.gridDataSource.options.schema.model;

                    if (columnModel.fields) {
                        var columnModelField = columnModel.fields[column.field];

                        if (columnModelField && columnModelField.type && columnModelField.type === 'number' && !column.attributes) {
                            column.attributes = {style: 'text-align: right;'};
                        }
                    }
                    // End: Numbers align right functionality

                    // TODO: review useless attributes for parent header columns

                    if (angular.isUndefined(column.hidden)) {
                        column.hidden = false;
                    }

                    if (column.hideDisabled !== true) {
                        column.hideDisabled = false;
                    }

                    if (typeof (column.width) === 'string') {
                        column.width = parseInt(column.width.match(/(\d+)(?:px)?/)[1]);
                    }

                    if (!angular.isDefined(column.sortable)) {
                        column.sortable = true;
                    }

                    if (column.tipTaggable) {
                        column.sortable = false;
                        column.groupable = false;
                        column.coolumnMenu = false;
                        column.menu = false;
                        column.filterable = {
                            messages: {
                                info: 'Show items contains all value(s):'
                            }
                        };
                        column.width = 200;
                        column.attributes = column.attributes || {class: 'align-center'};
                        column.template =
                            '<ul class="tip-grid-tag-list" ng-if=\'dataItem.' + column.field.toString() + '.length > 0\'>' +
                            '<li ng-repeat="item in dataItem.' + column.field.toString() + '">' +
                            '<span class="remove" ng-click="deleteItem(dataItem, item)">&times;</span>' +
                            '<div class="tip-cell-tag">{{item.name}}</div>' +
                            '</li>' +
                            '</ul>';
                    }

                    if (column.tipAction || column.tipCheckbox || column.tipFavorite || column.tipRadio) {
                        column.attributes = column.attributes || {class: 'align-center'};
                        column.attributes.class += ' tip-grid-header-padding-off';
                        column.nonHideable = true;
                        column.tipNoExport = true;
                        column.groupable = false;
                        column.coolumnMenu = false;
                        column.menu = false;
                        column.filterable = false;
                        column.reorderable = false;
                        column.stickyPosition = index;
                        column.sortable = false;
                        column.headerAttributes = {class: 'align-center tip-grid-header-padding-off'};
                    }

                    if (column.tipCheckbox) {
                        column.width = 30;
                        column.title = column.title || '';
                        column.template = '<tip-checkbox checkbox-class="k-form-checkbox-row" label-class="no-label" ' +
                            'tooltip-enable="!((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled)" uib-tooltip="{{options.tipCheckboxDisabledTooltip}}" tooltip-placement="right" ' +
                            'ng-disabled="(editableMode &&!options.tipActionColumnActive) || !((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled) || inlineEditing || !(tipCheckboxUserEnabled && tipCheckboxUserEnabled(dataItem[gridDataSource.options.schema.model.id]))" ' +
                            ((column.tipCheckboxFunction) ? 'checkbox-click="((!editableMode || options.tipActionColumnActive) && ((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled) && (!tipCheckboxUserEnabled || (tipCheckboxUserEnabled && tipCheckboxUserEnabled(dataItem[gridDataSource.options.schema.model.id])))) && !inlineEditing && rowSelectionHandler(dataItem) && (options.tipCheckboxFunction(dataItem, !selectedCheckboxes[dataItem[gridDataSource.options.schema.model.id]]))" ' : 'checkbox-click="(!editableMode || options.tipActionColumnActive) && ((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled)  && !inlineEditing  && (!tipCheckboxUserEnabled || (tipCheckboxUserEnabled && tipCheckboxUserEnabled(dataItem[gridDataSource.options.schema.model.id]))) && rowSelectionHandler(dataItem)" ') +
                            'model="selectedCheckboxes[dataItem[gridDataSource.options.schema.model.id]]" ' +
                            'checked="selectedCheckboxes[dataItem[gridDataSource.options.schema.model.id]]" />';

                        column.headerTemplate = '<tip-checkbox checkbox-class="k-form-checkbox-row" label-class="no-label" ng-if="gridDataSource._total" ng-disabled="editableMode && !options.tipActionColumnActive || inlineEditing" model="allChecked" checked="allChecked" checkbox-click="(!editableMode || options.tipActionColumnActive) && !inlineEditing && checkAll()" ></tip-checkbox>';
                    }

                    if (column.tipRadio) {
                        column.width = column.width || 52;
                        column.title = column.title || ' ';
                    }

                    if (column.tipAction) {
                        column.template = '<tip-manager-row-action-menu actions="options.actions" item="dataItem" most-recent-service="mostRecentService" refresh-grid="showMostRecent" ' +
                            'grid-data-source="gridDataSource" ng-disabled="editableMode && !options.tipActionColumnActive || inlineEditing"' +
                            'popup-position="\'' + (column.popupPosition || '') + '\'">' +
                            '</tip-manager-row-action-menu>';
                        column.width = 65;
                        column.title = column.title || 'Actions';
                    }

                    if (column.tipFavorite) {
                        column.width = 70;
                        column.title = column.title || 'Favorite';
                        column.template = '<tip-manager-favorite model="dataItem.' + column.field.toString() + '" favorite-action="options.tipFavoriteAction" item="dataItem" ></tip-manager-favorite>';
                        column.nonHideable = false;

                        column.attributes['ng-click'] = '$event.stopPropagation()'; // not ot propagate trought column.editor() and customAction($event), fixing BUG 107251
                        column.editor = function (container, options) {
                            var directivetString = angular.element(column.template);
                            directivetString.attr('name', options.field);
                            container.append(directivetString);
                        };

                        $scope.favoriteColumnPresent = true;
                    }

                    if (angular.isDefined(column.executor) && angular.isFunction(column.executor)) {
                        $scope.executors[column.field] = column.executor;
                    }

                    // if columns have child columns then some dimension settings should be skipped for parent
                    if (column.columns) {
                        column.headerAttributes = angular.merge({class: 'align-center'}, column.headerAttributes);
                        column.columns.forEach(applyColumnSettings);
                    } else {
                        if (column.locked === true) {
                            column.width = column.width || tipuiConfig.gridDefaultsColumnWidth;
                        }
                    }

                    if ($scope.options.tipTooltipHeader) {
                        column.headerAttributes = angular.merge({
                            'uib-tooltip': column.title,
                            'tooltip-append-to-body': 'true',
                            'tooltip-class': $scope.options.tipTooltip.isWhite ? 'white' : '', //
                            'tooltip-enable': 'columnVisible',
                            'tooltip-popup-delay': $scope.options.tipTooltip.tooltipDelay, //
                            'ng-mouseover': 'isColumnVisible($event)'
                        }, column.headerAttributes);
                    }

                    if (!column.headerTemplate) {
                        column.headerTemplate = '<span class="col-header-title' +
                            (!column.sortable && !column.tipCheckbox ? ' not-sortable' : '') + '">' + // TODO: check for other types (favorites, radio, actions)?
                            column.title + '</span><span class="ellipsis">&#8230;</span>';
                    }

                    if (angular.isDefined(column.type) && angular.isDefined(tipuiConfig.gridColumnTypeCurrency[column.type.code])) {
                        column.template = '<span class="currency currency-' + column.type.code.toLowerCase() + '" ng-bind="dataItem.' + column.field + '"></span>';
                    }
                }

                $scope.options.columns.forEach(applyColumnSettings);

                /*
                                        ** Apply column setting after list of columns is changed dynamically
                                        */
                $scope.$watch('options.columns.length', function (newValue, oldValue) {
                    if (newValue !== oldValue) {
                        $scope.options.columns.forEach(applyColumnSettings);
                    }
                }, true);

                /*
                                        ** Add binding to dataSource after gridDataSource is changed dynamically
                                        */
                $scope.$watch('gridDataSource.options.data', function (newValue, oldValue) {
                    if (newValue !== oldValue) {
                        addDataSourceBinding();
                    }
                }, true);

                $scope.isColumnVisible = function (event) {
                    if (angular.isUndefined(event)) {
                        return;
                    }
                    var $elem = $(event.target),
                        $header = $elem.closest('.k-grid-header-wrap, .k-grid-header-locked');
                    $scope.columnVisible = ($header.offset().left + $header.width() > $elem.offset().left + $elem.width());
                };

                $scope.$on('kendoWidgetCreated', function (event) {
                    event.stopPropagation();

                    /* Adding created grid to grid collection service */
                    tipGridCollection.set(event.targetScope.grid, $scope.widgetId);

                    $scope.grid = tipGridCollection.get($scope.widgetId);
                    if (!$scope.grid) {
                        return false;
                    }

                    // TODO refactor: presets should be set by presets manager
                    //								it prepares preset.jsonData in special way and updates $scope.selectedPreset member
                    //								the code below suitable only for initial system preset setup, not for update

                    /* Adding system presets only once, to prevent interaction with column manager and other tools */
                    if (tipPresetsCollection.getSystemPresets(tipuiConfig.currentModule.title, $scope.widgetId).length === 0) {
                        /* Adding system defined presets to presets collection service for later usage in presets manager directive */
                        tipPresetsCollection.addSystemPresets(tipuiConfig.currentModule.title, $scope.widgetId, $scope.presets);
                    }

                    var systemDefaultOptions = $scope.grid.getOptions();
                    systemDefaultOptions = angular.merge({}, $scope.options, systemDefaultOptions);
                    systemDefaultOptions.filter = systemDefaultOptions.dataSource.filter;
                    var preset = {
                        name: 'System Default',
                        widgetId: $scope.widgetId,
                        jsonData: systemDefaultOptions
                    };
                    /* Setting system default preset */
                    if (tipPresetsCollection.getSystemDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId) === null) {
                        tipPresetsCollection.addSystemPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                        tipPresetsCollection.setSystemDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                    } // else {
                    //	tipPresetsCollection.updateSystemPreset(tipuiConfig.currentModule.title, $scope.widgetId, 0, preset);
                    // }
                    // tipPresetsCollection.setSystemDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);

                    tipGridResize.adjustColumnWidths($scope.grid);

                    // For backwards compatibility
                    $rootScope.grid[$scope.widgetId] = event.targetScope.grid;

                    function windowResizeHandler() {
                        tipGridResize.adjustColumnWidths($scope.grid);
                    }

                    angular.element(window).on('resize', windowResizeHandler);

                    $scope.$on('$destroy', function () {
                        angular.element(window).off('resize', windowResizeHandler);
                    });

                    $scope.grid.bind('dataBound', function () {
                        var grid = $scope.grid;

                        if ($scope.detailsTmplPath) {
                            expandRows(this);
                        }

                        // ... make the .message.empty visible
                        if (unwatchLoader) {
                            unwatchLoader();
                        }
                        processScrolls(grid);

                        if (grid && grid.element && grid.element.is(':visible') && grid.table) {
                            $timeout(function () {
                                var grid = $scope.grid;
                                if (grid && grid.table) {
                                    grid.resize();
                                    if (grid.lockedTable) {
                                        grid._adjustRowsHeight(grid.table, grid.lockedTable);
                                        grid._adjustLockedHorizontalScrollBar();
                                        grid.content.scrollTop(0);
                                        grid.lockedContent.scrollTop(0);
                                    }
                                }
                            });
                        }

                        $scope.isDataBound = true;

                        toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'hide');
                        toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked'), 'hide');
                        if (angular.isDefined(grid.dataSource._total) && Number(grid.dataSource._total) === 0 && angular.isDefined(messageEmptyTxtSpanVisibilitySwitch)) {
                            window[messageEmptyTxtSpanVisibilitySwitch] = true;
                        }

                        tipSelectionManagement.markRows($scope);

                        // force to update grid (Kendo bug)
                        tipGridCommon.forceGridLockedContentRedraw(grid);

                        tipGridResize.columnResizeBinder(grid);

                        tipGridCommon.applyMinMaxHeights(grid, $scope.options.tipMinHeight, $scope.options.tipMaxHeight);

                        tipGridResize.adjustColumnWidths(grid);
                    });

                    $scope.grid.bind('excelExport', function () {
                        toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'hide');
                    });

                    $scope.grid.bind('pdfExport', function () {
                        toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'hide');
                        toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'show');
                        setTimeout(function () {
                            toggleSpinner(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'), 'hide');
                        }, 2000);
                    });

                    // Some edge cases require the binging to happen sonner
                    tipGridResize.columnResizeBinder($scope.grid);

                    tipGridCommon.applyMinMaxHeights($scope.grid, $scope.options.tipMinHeight, $scope.options.tipMaxHeight);

                    tipGridCommon.toggleEllipsisInGrid($scope.grid);

                    tipMessageBus.subscribe({
                        module: 'tipui',
                        channel: 'tipui',
                        topic: 'grid.presets.changed',
                        callback: function (envelope, data) {
                            tipGridCommon.toggleEllipsisInGrid($scope.grid);
                        }
                    });

                    function processColumnVisibility() {
                        processScrolls($scope.grid);
                        tipGridResize.adjustColumnWidths($scope.grid);
                    }

                    $scope.grid.bind('columnHide', processColumnVisibility);

                    $scope.grid.bind('columnShow', processColumnVisibility);

                    var expandedList = {};

                    $scope.grid.bind('detailCollapse', function (e) {
                        expandedList[this.dataItem(e.masterRow).id] = false;

                        processScrolls($scope.grid);
                    });
                    $scope.grid.bind('detailExpand', function (e) {
                        expandedList[this.dataItem(e.masterRow).id] = true;

                        processScrolls($scope.grid);
                    });

                    if ($scope.options.dirtyCheck) {
                        tipDirtyCheckService.addGrid($scope.widgetId, $scope.grid);
                        $scope.$on('$destroy', function () {
                            tipDirtyCheckService.removeGrid($scope.widgetId);
                        });
                    }

                    function expandRows(grid) {
                        grid.tbody.find('> tr.k-master-row').each(function () {
                            var id = grid.dataItem(this).id;

                            if (expandedList.hasOwnProperty(id) && expandedList[id]) {
                                grid.expandRow(this);
                            }
                        });
                    }

                    $scope.grid.bind('dataBinding', function (e) {
                        if ($scope.options.pageable !== false) {
                            $scope.pager.page = e.sender.pager.page() - 1;
                        }
                    });

                    if ($scope.grid && $scope.grid.options.reorderable) {
                        $scope.grid.bind('columnReorder', tipGridResize.preventColumnReorder);
                    }

                    if (angular.isUndefined($scope.selectedCheckboxes)) {
                        tipSelectionManagement.setupScope($scope);
                    }

                    $scope.grid.bind('saveChanges', onGridSaveChanges);
                });

                function onGridSaveChanges() {
                    $scope.gridDataSource.isSavingProcess = true;
                    var onResult = function (e) {
                        if (e.response) {
                            $scope.gridDataSource.isSavingProcess = false;
                            $scope.gridDataSource.unbind('requestEnd', onResult);
                        }
                    };
                    $scope.gridDataSource.bind('requestEnd', onResult);
                }

                $(function () {
                    /*
                                             if taggable columns in grid present, then show tooltips for ellipsised tags
                                             */
                    if ($scope.options.columns.filter(function (obj) {
                            return obj.tipTaggable;
                        }).length > 0) {
                        /*
                                                     timeout used because components should appear in DOM
                                                     */
                        $timeout(function () {
                            tipGridTooltip($('.tip-grid-tag-list'), '.tip-cell-tag');
                        }, 0);
                    }
                });

                function processScrolls(context) {
                    var gridContent = angular.element(context.wrapper[0]).find('.k-grid-content');
                    var scrolls = tipGridCommon.contentHasScrolls(gridContent);
                    gridContent.addClass('no-vertical-scroll no-horizontal-scroll');
                    if (scrolls.vertical) {
                        gridContent.removeClass('no-vertical-scroll');
                    }
                    if (scrolls.horizontal) {
                        gridContent.removeClass('no-horizontal-scroll');
                    }
                }

                function initPager(context) {
                    if (context.pager) {
                        var dataSourcePageSize = context.dataSource.pageSize();
                        var optionsPageSize = context.options.pageable ? context.options.pageable.pageSize : null;
                        var minSize = dataSourcePageSize;
                        if (optionsPageSize) {
                            minSize = dataSourcePageSize > optionsPageSize ? optionsPageSize : dataSourcePageSize;
                        }
                        var isOptionsInitialSize = minSize === context.pager.pageSize() || context.dataSource.data().length <= minSize;
                        if (context.pager.totalPages() === 0 || (context.dataSource.totalPages() === 1 && (isOptionsInitialSize))) {
                            context.pager.element.find('> *:not(.k-pager-info)').hide();
                        } else {
                            context.pager.element.find('> *:not(.k-pager-info)').show();
                        }
                    }
                }

                tipGridCommon.applyInlineEditingAction($scope);

                $scope.isCustomButtonsModeEditable = function (item) {
                    return item.mode === 'editable' || angular.isUndefined(item.mode);
                };

                $scope.isCustomButtonsModeReadable = function (item) {
                    return item.mode === 'readable' || angular.isUndefined(item.mode);
                };
            }
        };
    });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipTreelist', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/tip-tree-list.html',
      scope: {
        tipuiConfig: '=',
        gridDataSource: '=',
        options: '=',
        widgetId: '@',
        selectedRows: '=?',
        mostRecentService: '=?'
      },
      controller: function ($scope, $rootScope, $timeout, $document, $compile, widgetService, tipInitTaggableFilter, tipGridTooltip,
        commonConfig, tipSelectionManagement, tipMessageBus, tipNotification, tipGridCollection, tipuiConfig, tipLoader, $interval, tipGridResize, tipGridCommon) {
        if (angular.isUndefined($scope.options) || angular.isUndefined($scope.options.columns) || angular.isUndefined($scope.widgetId)) {
          return false;
        }

        /*
				 setup base grid options
				 */
        $scope.options.filterable = angular.isDefined($scope.options.filterable) ? $scope.options.filterable : tipuiConfig.gridDefaultsFilterable;
        $scope.options.fullSearchDebounce = $scope.options.fullSearchDebounce || tipuiConfig.gridDefaultsSearchDebounce;
        $scope.options.legacyExport = angular.isDefined($scope.options.legacyExport) ? $scope.options.legacyExport : tipuiConfig.gridDefaultsLegacyExport;
        $scope.options.pageable = angular.isDefined($scope.options.pageable) ? $scope.options.pageable : tipuiConfig.gridDefaultsPageable;
        $scope.options.reorderable = angular.isDefined($scope.options.reorderable) ? $scope.options.reorderable : tipuiConfig.gridDefaultsReorderable;
        $scope.options.resizable = angular.isDefined($scope.options.resizable) ? $scope.options.resizable : tipuiConfig.gridDefaultsResizable;
        $scope.options.scrollable = angular.isDefined($scope.options.scrollable) ? $scope.options.scrollable : tipuiConfig.gridDefaultsScrollable;
        $scope.options.sortable = angular.isDefined($scope.options.sortable) ? $scope.options.sortable : tipuiConfig.gridDefaultsSortable;
        $scope.options.tipActionColumnActive = angular.isDefined($scope.options.tipActionColumnActive) ? $scope.options.tipActionColumnActive : false;
        $scope.options.tipTooltipHeader = angular.isDefined($scope.options.tipTooltipHeader) ? $scope.options.tipTooltipHeader : tipuiConfig.gridDefaultsTooltipHeader;
        $scope.options.tipTooltip = angular.isDefined($scope.options.tipTooltip) ? $scope.options.tipTooltip : tipuiConfig.gridDefaultsTooltip;
        $scope.options.toolbarActions = angular.isDefined($scope.options.toolbarActions) ? $scope.options.toolbarActions : {};
        $scope.options.toolbarButtons = $scope.options.toolbarButtons || {};
        $scope.options.toolbarButtons = angular.merge(angular.copy(tipuiConfig.gridDefaultsToolbarButtons), $scope.options.toolbarButtons);
        $scope.options.exportToPdf = $scope.options.exportToPdf || { exportAllRows: $scope.options.pdf && $scope.options.pdf.allPages };
        $scope.options.excel = $scope.options.excel || {allPages: tipuiConfig.gridDefaultsExport.IS_ALL_PAGES_EXPORTED};
        $scope.options.spinnerOptions = angular.isDefined($scope.options.spinnerOptions) ? $scope.options.spinnerOptions : $scope.options.spinnerOptions = {
          hideSpinner: false
        };

        $scope.editableMode = false;

        /*
				Check the requeirements for persisting the outcome of Drag and Drop
				*/
        if (angular.isDefined($scope.options.editable) && $scope.options.editable.move === true &&
						angular.isDefined($scope.options.dataSource) && angular.isDefined($scope.options.dataSource.options) && $scope.options.dataSource.options.batch === true &&
						angular.isDefined($scope.options.dataSource.transport) && angular.isDefined($scope.options.dataSource.transport.options) &&
						angular.isDefined($scope.options.dataSource.transport.options.update) && angular.isDefined($scope.options.dataSource.transport.options.parameterMap)) {
          $scope.tipDragDropPersist = true;
        }

        if (angular.isDefined($scope.options.tipDetails) && $scope.options.tipDetails) {
          angular.forEach($scope.options.toolbarButtons, function (value, key) {
            $scope.options.toolbarButtons[key] = false;
          });
        }
        /*
				 columnMenu should be always hidden
				 */
        $scope.options.columnMenu = tipuiConfig.gridDefaultsColumnMenu;

        if (angular.isUndefined($rootScope.grid)) {
          $rootScope.grid = [];
        }
        $scope.selectedRows = $scope.selectedRows || {};
        $scope.pager = {
          page: 0
        };

        if (angular.isDefined($scope.options.batchActions)) {
          $scope.$watch('selectedRows', function (newValue) {
            $scope.showBatchManager = Object.keys(newValue).length > 1;
          }, true);
        }

        if (angular.isDefined($scope.mostRecentService)) {
          $scope.toggleMostRecent = function () {
            if (!$scope.showMostRecent) {
              $scope.showMostRecent = true;
              $scope.mostRecentService.fetchRows($scope.gridDataSource);
            } else {
              $scope.showMostRecent = false;
              $scope.mostRecentService.restoreRows($scope.gridDataSource);
            }
          };
        }

        $scope.isDataBound = false;
        var originalDataBound = $scope.options.dataBound;

        $scope.options.dataBound = function () {
          expandRows(this);
          $scope.isDataBound = true;

          if ($scope.grid && $scope.grid.wrapper) {
            tipLoader.stopComponentLoader(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'));
            tipLoader.stopComponentLoader(angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked'));
          }
          if (originalDataBound) {
            originalDataBound.call(this, arguments);
          }
        };

        var unwatchLoader;
        function addDataSourceBinding () {
          $scope.gridDataSource.bind('requestStart', function (data) {
            if (data.sender.transport && data.sender.transport.data && data.sender.transport.data.length) {
              return;
            }
            $scope.isDataBound = false;
            if ($scope.grid && $scope.grid.wrapper) {
              showLoader();
            } else {
              unwatchLoader = $scope.$watch('grid', function () {
                if (!$scope.isDataBound) {
                  showLoader();
                }
              });
            }
          });

          $scope.gridDataSource.bind('change', function () {
            $scope.$broadcast('data-source-change');
            /*
						 The Set Timeout is here because Kendo was overwriting our settings after completing the change.
						 Also Kendo doesn't provide an event that fires after the operation is finalized.
						 */
            setTimeout(tipGridResize.adjustColumnWidths($scope.grid));
          });
        }

        addDataSourceBinding();

        function showLoader () {
          if ($scope.options.spinnerOptions.hideSpinner) {
            return false;
          }
          var gridContent = angular.element($scope.grid.wrapper[0]).find('.k-grid-content'),
            gridContentLocked = angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked');
          gridContent.show(); // kendo treelist hide '.k-grid-content' before data is loaded
          tipLoader.startComponentLoader(gridContent);
          if (gridContentLocked) {
            gridContentLocked.show(); // kendo treelist hide '.k-grid-content' before data is loaded
            tipLoader.startComponentLoader(gridContentLocked);
          }
        }

        /*
				 column filter button click handler (used for Taggable columns filter)
				 */
        var baseFilterMenuInit = $scope.options.filterMenuInit;

        $scope.options.filterMenuInit = function (e) {
          var currentColumn = tipGridCommon.filterColumns($scope.grid.columns,
            function (column) {
              return (!column.hidden && column.field === e.field);
            })[0];

          /*
					 check if click on taggabale columns then biuld custom tag-filter UI with custom logic
					 */
          if (currentColumn && currentColumn.tipTaggable) {
            tipInitTaggableFilter.init.call(this, e, tipGridTooltip);
          }

          if (baseFilterMenuInit) { baseFilterMenuInit.apply(this, arguments); }

          /*
					 ** TODO: after upding kendo version need to replace with filterMenuOpen even
					 */
          e.container.data('kendoPopup').bind('open', function () {
            var lastColumn = tipGridCommon.getLastVisibleColumn($scope.grid, $scope.grid.columns, false);

            if (currentColumn === lastColumn) {
              $(this.element).addClass('k-filter-menu-last');
            }
          });
        };

        // Use this fix only when .message.empty is being defined before hand
        if (angular.isDefined($scope.options.pageable) &&
					angular.isDefined($scope.options.pageable.messages)) {
          // Do not regenerate ID if usable component KendoUi has .message.empty already defined
          if (angular.isUndefined($scope.options.pageable.messages.__message_empty_placeholder_id)) {
            $scope.options.pageable.messages.__message_empty_placeholder_id = Math.floor(Math.random() * Math.pow(10, 12));
          }

          // Generate message empty txt placeholder
          var messageEmptyTxtSpanId = 'k_pager_message_empty_placeholder_' + 0;
          var messageEmptyTxtSpanVisibilitySwitch = messageEmptyTxtSpanId + '_visibility_switch';
          var messageEmptyTxtControlSnippetId = messageEmptyTxtSpanId + '_control_snippet';

          // Spice up .message.empty with some witchcraft >:]
          var __displayMessageEmptyTextIfNecessary = function (spanId, switchName) {
            var doDisplay = false;

            if (typeof window[switchName] !== 'undefined' && window[switchName] === true) {
              doDisplay = true;
            }

            // Switch message state from hidden to displayable
            var targetSpan = document.getElementById(spanId);

            // Maybe we should polling element waiter to make sure this element is defined,
            // without that advanced check it could fail with those weird browsers
            if (targetSpan !== null) {
              if (doDisplay === true) {
                targetSpan.style.display = 'block';
              } else {
                targetSpan.style.display = 'none';
              }
            }
          };

          // As KendoUI watches for $scope.options changes and rerenders, when $scope.options.pageable.messsage.empty
          // changes, we must workaround this like so - by controlling .empty.message text visibility from a decoupled stance
          var generateMessageEmptyHtml = function (text) {
            return '<span style="display:none" id="' + messageEmptyTxtSpanId + '">' + text + '</span>' +
							'<script type="text/javascript" id="' + messageEmptyTxtControlSnippetId + '">' +
							'(' + __displayMessageEmptyTextIfNecessary.toString() + ')("' + messageEmptyTxtSpanId + '","' + messageEmptyTxtSpanVisibilitySwitch + '")' +
							'</script>';
          };

          var updateMessageEmptyHtml = function (newMessage, oldMessage) {
            if (angular.isUndefined(oldMessage)) {
              oldMessage = '';
            }

            if (String(newMessage) !== String(oldMessage) && angular.isDefined(newMessage) &&
							// Make sure we have only one modified custom snippet in message
							String(newMessage).indexOf(messageEmptyTxtControlSnippetId) === -1) {
              // Someone wants to update .message.empty.
              // Lets allow them to do it, but modify their message a bit
              $scope.options.pageable.messages.empty = generateMessageEmptyHtml(newMessage);
            }
          };

          // Lets save already predefined setting for later use
          if (angular.isDefined($scope.options.pageable) &&
						angular.isDefined($scope.options.pageable.messages) &&
						angular.isDefined($scope.options.pageable.messages.empty)) {
            updateMessageEmptyHtml($scope.options.pageable.messages.empty);
          }

          $scope.$watch(
            function ($scope) {
              return $scope.options.pageable.messages.empty;
            },
            updateMessageEmptyHtml
          );

          // Hide this message, when someone asked tipui to perform search
          $rootScope.$on('tipui.search.performed', function () {
            // Hide it for a while
            window[messageEmptyTxtSpanVisibilitySwitch] = false;

            // Apply visibility change
            __displayMessageEmptyTextIfNecessary(messageEmptyTxtSpanId, messageEmptyTxtSpanVisibilitySwitch);
          });
        }

        // always should be hidden default 'refresh' button in footer
        if (angular.isDefined($scope.options) && angular.isDefined($scope.options.pageable)) {
          $scope.options.pageable.refresh = false;
        }
        // TODO we should handle absent mandatory parameters
        if (angular.isDefined($scope.gridDataSource)) {
          $scope.gridDataSource.pageSize = angular.isUndefined($scope.gridDataSource.pageSize) ? 30 : $scope.gridDataSource.pageSize;
        }

        /*
				 update not customized columns settings
				 setup predefined field settings for specially marked columns
				 */
        $scope.favoriteColumnPresent = false;
        $scope.executors = {};

        function applyColumnSettings (column, index) {
          // Start: Numbers align right functionality
          var columnField = column.field;
          var columnModel = $scope.gridDataSource.options.schema.model;

          if (columnModel.fields) {
            var columnModelField = columnModel.fields[columnField];

            if (columnModelField && columnModelField.type && columnModelField.type === 'number' && !column.attributes) {
              column.attributes = { style: 'text-align: right;' };
            }
          }

          // End: Numbers align right functionality

          // column.headerAttributes = column.headerAttributes || {class: 'align-center k-header'};

          // TODO: review useless attributes for parent header columns

          if (angular.isObject(column.headerAttributes)) {
            angular.merge(column.headerAttributes, { id: index });
          } else {
            column.headerAttributes = { id: index };
          }

          if (angular.isUndefined(column.hidden)) {
            column.hidden = false;
          }

          if (column.hideDisabled !== true) {
            column.hideDisabled = false;
          }

          if (angular.isDefined(column.expandable) && column.expandable === true) {
            column.hideDisabled = true;
          }

          if (typeof (column.width) === 'string') {
            column.width = parseInt(column.width.match(/(\d+)(?:px)?/)[1]);
          }

          if (column.tipTaggable) {
            column.sortable = false;
            column.groupable = false;
            column.coolumnMenu = false;
            column.menu = false;
            column.filterable = {
              messages: {
                info: 'Show items contains all value(s):'
              }
            };
            column.width = 200;

            column.attributes = column.attributes || { class: 'align-center' };
            column.template =
							'<ul class="tip-grid-tag-list" ng-if=\'dataItem.' + column.field.toString() + '.length > 0\'>' +
							'<li ng-repeat="item in dataItem.' + column.field.toString() + '">' +
							'<span class="remove" ng-click="deleteItem(dataItem, item)">&times;</span>' +
							'<div class="tip-cell-tag">{{item.name}}</div>' +
							'</li>' +
							'</ul>';
          }
          if (column.tipAction || column.tipCheckbox || column.tipFavorite) {
            column.attributes = column.attributes || { class: 'align-center' };
            column.attributes.class += ' tip-grid-header-padding-off';
            column.nonHideable = true;
            column.tipNoExport = true;
            column.groupable = false;
            column.editable = false;
            column.columnMenu = false;
            column.menu = false;
            column.filterable = false;
            column.reorderable = false;
            column.stickyPosition = index;
            column.sortable = false;
            column.headerAttributes = angular.merge({ class: 'align-center tip-grid-header-padding-off k-header' }, column.headerAttributes);
          }
          if (column.tipAction) {
            column.template = '<tip-manager-row-action-menu actions="options.actions" item="dataItem" most-recent-service="mostRecentService" refresh-grid="showMostRecent" ' +
							'grid-data-source="gridDataSource" ng-disabled="editableMode && !options.tipActionColumnActive || inlineEditing"' +
              'popup-position="\'' + (column.popupPosition || '') + '\'">' +
              '</tip-manager-row-action-menu>';
            column.width = 65;
            column.title = column.title || 'Actions';
          }
          if (column.tipCheckbox) {
            column.width = 30;
            column.title = column.title || '';
            column.template = '<tip-checkbox checkbox-class="k-form-checkbox-row" label-class="no-label" ' +
							'tooltip-enable="!((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled)" uib-tooltip="{{options.tipCheckboxDisabledTooltip}}" tooltip-placement="right" ' +
							'ng-disabled="(editableMode &&!options.tipActionColumnActive) || !((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled) || inlineEditing" ' +
							'checkbox-click="((!editableMode || options.tipActionColumnActive) && ((options.tipCheckboxEnabled && options.tipCheckboxEnabled(dataItem)) || !options.tipCheckboxEnabled)) && !inlineEditing && rowSelectionHandler(dataItem)" ' +
							'model="selectedCheckboxes[dataItem[gridDataSource.options.schema.model.id]]" ' +
							'checked="selectedCheckboxes[dataItem[gridDataSource.options.schema.model.id]]" />';
            column.headerTemplate = '<span class="tipDirectiveHolder"></span>';
            $scope.triggerHeader = true;
          }
          if (column.tipFavorite) {
            column.width = 70;
            column.title = column.title || 'Favorite';
            column.template = '<tip-manager-favorite model="dataItem.' + column.field.toString() + '" favorite-action="options.tipFavoriteAction" item="dataItem" ></tip-manager-favorite>';
            column.nonHideable = false;
            column.attributes['ng-click'] = '$event.stopPropagation()'; // not ot propagate trought column.editor() and customAction($event), fixing BUG 107251
            column.editor = function (container, options) {
              var directivetString = angular.element(column.template);
              directivetString.attr('name', options.field);
              container.append(directivetString);
            };
            $scope.favoriteColumnPresent = true;
          }
          if (angular.isDefined(column.executor) && angular.isFunction(column.executor)) {
            $scope.executors[column.field] = column.executor;
          }
          // if columns have child columns then some dimension settings should be skipped for parent
          if (column.columns) {
            column.headerAttributes = angular.merge(column.headerAttributes, { class: 'align-center tip-grid-header-padding-off' });
            column.columns.forEach(applyColumnSettings);
          } else {
            column.width = column.width || tipuiConfig.gridDefaultsColumnWidth;
          }
          if ($scope.options.tipTooltipHeader) {
            column.headerAttributes = angular.merge({
              'uib-tooltip': column.title,
              'tooltip-append-to-body': 'true',
              'tooltip-class': $scope.options.tipTooltip.isWhite ? 'white' : '',
              'tooltip-enable': 'columnVisible',
              'tooltip-popup-delay': $scope.options.tipTooltip.tooltipDelay,
              'ng-mouseover': 'isColumnVisible($event)'
            }, column.headerAttributes);
          }
          if (!column.headerTemplate) {
            column.headerTemplate = '<span class="col-header-title' +
							(!column.sortable && !column.tipCheckbox ? ' not-sortable' : '') + '">' +
							column.title + '</span><span class="ellipsis">...</span>';
          }
        }

        $scope.options.columns.forEach(applyColumnSettings);

        /*
				 ** Apply column setting after list of columns is changed dynamically
				 */
        $scope.$watch('options.columns.length', function (newValue, oldValue) {
          if (newValue !== oldValue) {
            $scope.options.columns.forEach(applyColumnSettings);
          }
        }, true);

        /*
				 ** Add binding to dataSource after gridDataSource is changed dynamically
				 */
        $scope.$watch('gridDataSource.options.data', function (newValue, oldValue) {
          if (newValue !== oldValue) {
            addDataSourceBinding();
          }
        }, true);

        $scope.isColumnVisible = function (event) {
          if (angular.isUndefined(event)) {
            return;
          }
          var $elem = $(event.target),
            $header = ($elem.closest('.k-grid-header-wrap').length) ? $elem.closest('.k-grid-header-wrap') : $elem.closest('.k-grid-header').find('.k-grid-header-wrap');
          $scope.columnVisible = ($header.offset().left + $header.width() > $elem.offset().left + $elem.width());
        };

        var expandedList = {};

        $scope.$on('kendoWidgetCreated', function (event) {
          event.stopPropagation();

          tipGridCollection.set(event.targetScope.grid, $scope.widgetId);

          $scope.grid = tipGridCollection.get($scope.widgetId);
          if (!$scope.grid) {
            return false;
          }

          delete $scope.grid.options.$angular;

          // For backwards compatibility
          $rootScope.grid[$scope.widgetId] = event.targetScope.grid;

          if ($scope.tipDragDropPersist) {
            $scope.grid.bind('dragend', function (e) {
              $scope.grid.editRow(e.originalEvent.target.parentNode);
              $scope.grid.saveRow();
            });
          }

          var tempModel;

          $scope.grid.bind('dataBinding', function () {
            // copy data to temp object, while column reordering data is lost
            if ($scope.reordering && $scope.inlineEditing &&
								$scope.grid.editor && $scope.grid.editor.editable) {
              tempModel = angular.copy($scope.grid.editor.editable.options.model);
            }
          });

          $scope.grid.bind('dataBound', function () {
            if (unwatchLoader) {
              unwatchLoader();
            }

            updateInlineEditingData();

            // ... make the .message.empty visible
            $scope.isDataBound = true;
            tipLoader.stopComponentLoader(angular.element($scope.grid.wrapper[0]).find('.k-grid-content'));
            tipLoader.stopComponentLoader(angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked'));
            if (angular.isDefined($scope.gridDataSource._total) && Number($scope.gridDataSource._total) === 0 && angular.isDefined(messageEmptyTxtSpanVisibilitySwitch)) {
              window[messageEmptyTxtSpanVisibilitySwitch] = true;
            }

            tipSelectionManagement.markRows($scope);

            tipGridCommon.applyMinMaxHeights($scope.grid, $scope.options.tipMinHeight, $scope.options.tipMaxHeight);

            tipGridResize.adjustColumnWidths($scope.grid);
          });

          function updateInlineEditingData () {
            if ($scope.reordering && $scope.inlineEditing) {
              $scope.grid.editRow($scope.currentEditRow);

              var editOptions = $scope.grid.editor.editable.options,
                model = editOptions.model,
                fields = editOptions.fields;

              // copy data from previously saved model, while column reordering data is lost
              fields.forEach(function (fieldObj) {
                var field = fieldObj.field;
                model.set(field, tempModel[field]);
              });

              $scope.changeNextRowPosition(5);

              $scope.reordering = false;
            }
          }

          function windowResizeHandler () {
            tipGridResize.adjustColumnWidths($scope.grid);
          }

          $scope.grid.bind('columnHide', windowResizeHandler);
          $scope.grid.bind('columnShow', windowResizeHandler);

          tipGridResize.adjustColumnWidths($scope.grid);

          angular.element(window).on('resize', windowResizeHandler);

          $scope.$on('$destroy', function () {
            angular.element(window).off('resize', windowResizeHandler);
          });

          $scope.grid.bind('collapse', function (e) {
            expandedList[e.model.id] = false;
          });
          $scope.grid.bind('expand', function (e) {
            expandedList[e.model.id] = true;
          });

          /*
					 register column resize action handlers
					 */
          tipGridResize.columnResizeBinder($scope.grid);

          if ($scope.grid && $scope.grid.options.reorderable) {
            $scope.grid.bind('columnReorder', function (e) {
              $scope.reordering = true;

              if (!tipGridResize.preventColumnReorder(e)) {
                // For treelist need to remove focus for all inputs to save data in model,
                // because model get data only on blur event
                if ($scope.currentEditRow) {
                  $scope.currentEditRow.find('> td input:focus').blur();
                }
              }
            });
          }

          if (angular.isUndefined($scope.selectedCheckboxes)) {
            tipSelectionManagement.setupScope($scope);
          }

          if ($scope.triggerHeader) {
            var html = '<tip-checkbox checkbox-class="k-form-checkbox-row" label-class="no-label" ng-if="gridDataSource._total" ng-disabled="editableMode && !options.tipActionColumnActive || inlineEditing" model="allChecked" checked="allChecked" checkbox-click="(!editableMode || options.tipActionColumnActive) && !inlineEditing && checkAll()" ></tip-checkbox>';

            var el = $compile(html)($scope);

            angular.element($scope.grid.wrapper[0]).find('.tipDirectiveHolder').parent().append(el);
            angular.element($scope.grid.wrapper[0]).find('.tipDirectiveHolder').remove();
          }

          tipGridCommon.applyMinMaxHeights($scope.grid, $scope.options.tipMinHeight, $scope.options.tipMaxHeight);

          tipGridCommon.toggleEllipsisInGrid($scope.grid);
        });

        function expandRows (grid) {
          grid.tbody.find('tr.k-treelist-group').each(function () {
            var id = grid.dataItem(this).id;

            if (expandedList.hasOwnProperty(id)) {
              if (expandedList[id]) {
                grid.expand(this);
              } else {
                grid.collapse(this);
              }
            }
          });
        }

        $(function () {
          /*
					 if taggable columns in grid present, then show tooltips for ellipsised tags
					 */
          if ($scope.options.columns.filter(function (obj) {
            return obj.tipTaggable;
          }).length > 0) {
            /*
						 timeout used because components should appear in DOM
						 */
            $timeout(function () {
              tipGridTooltip($('.tip-grid-tag-list'), '.tip-cell-tag');
            }, 0);
          }
        });

        tipGridCommon.applyInlineEditingAction($scope);
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .factory('tipDialogFactory', ['$uibModal', function ($uibModal) {
    return {
      confirmation: function (options) {
        return $uibModal.open({
          animation: true,
          templateUrl: 'components/tipui/common/templates/tip-confirmation.html',
          controller: 'tipConfirmationCtrl',
          resolve: {
            options: function () {
              return options;
            }
          },
          windowClass: options.windowClass
        });
      }
    };
  }]);

'use strict';

angular.module('tipui.core.grid')
  .factory('tipSelectionManagement', function ($timeout, $rootScope, tipGridCollection) {
    var toggleSelectedRowClass = function (grid, identifier, dataSource, operation) {
      identifier = identifier + '';
      angular.forEach(grid.dataSource.view(), function (row) {
        var id = row[dataSource.options.schema.model.id] + '';
        if (id === identifier) {
          if (operation === 'add') {
            $('tr[data-uid=\'' + row.uid + '\']').addClass('k-state-selected');
          } else if (operation === 'remove') {
            $('tr[data-uid=\'' + row.uid + '\']').removeClass('k-state-selected');
          }
        }
      });
    };

    var markSelectedCheckboxes = function (selectedCheckboxes, difference, value, grid, dataSource) {
      angular.forEach(difference, function (key) {
        selectedCheckboxes[key] = value;
        toggleSelectedRowClass(grid, key, dataSource, value ? 'add' : 'remove');
      });
    };

    return {
      setupScope: function ($scope) {
        // console.log($scope.widgetId);

        $scope.selectedCheckboxes = {};
        $scope.allChecked = false;
        $scope.checkedPages = [];
        $scope.seq = [];
        $scope.tipCheckboxUserDisabledArray = {};
        // console.log(tipGridCollection.getAll());

        $scope.$watch('selectedRows', function (newValue, oldValue) {
          var newKeys = Object.keys(newValue);
          var oldKeys = Object.keys(oldValue);
          var grid = tipGridCollection.get($scope.widgetId);
          if (newKeys.length === 0) {
            $scope.seq = [];
          }
          if (newKeys.length > oldKeys.length) {
            $scope.seq.push($(newKeys).not(oldKeys).get()[0]);
            markSelectedCheckboxes($scope.selectedCheckboxes, $(newKeys).not(oldKeys).get(), true, grid, $scope.gridDataSource);
          }
          if (newKeys.length < oldKeys.length) {
            var index = $scope.seq.indexOf($(oldKeys).not(newKeys).get()[0]);
            $scope.seq.splice(index, 1);
            markSelectedCheckboxes($scope.selectedCheckboxes, $(oldKeys).not(newKeys).get(), false, grid, $scope.gridDataSource);
          }

          if (angular.isDefined(grid)) {
            // to check or not to check checkAll checkbox
            var data = angular.copy(grid.dataSource.view());
            var hasSubitems = data[0] && data[0].items;
            var pageData = hasSubitems ? getItemList(data) : data;
            var hasCheckedAll = true; // all rows that could be checked, are checked. First assumption : 'true'

            angular.forEach(pageData, function (row) {
              var id = row[$scope.gridDataSource.options.schema.model.id];
              var isUnselected = angular.isUndefined(newValue[id]);
              var isEnabled = !$scope.options.tipCheckboxEnabled || $scope.options.tipCheckboxEnabled(row);

              if (isUnselected && isEnabled) {
                hasCheckedAll = false;
              }
            });
            $scope.checkedPages[$scope.pager.page] = Boolean(pageData.length) && hasCheckedAll;
            toggleAllChecked($scope.pager);
          }

          $timeout(function () {
            $scope.$broadcast('selectedRows.changed', grid, $scope.seq);
          });
        }, true);

        $scope.rowSelectionHandler = function (item) {
          var identifier = item[$scope.gridDataSource.options.schema.model.id];
          var row = $scope.selectedRows[identifier];

          /* BUG  84878 */
          /* var data = tipGridCollection.get($scope.widgetId).dataSource.data();

                              if((data.length -1) == Object.keys($scope.selectedRows).length) {
                                  $scope.checkAll();
                              } */

          if (angular.isUndefined(row)) {
            $scope.selectedRows[identifier] = item;
          } else {
            delete $scope.selectedRows[identifier];
          }

          function countProperties (obj) {
            var count = 0;

            for (var prop in obj) {
              if (obj.hasOwnProperty(prop)) {
                ++count;
              }
            }

            return count;
          }

          if (countProperties($scope.selectedRows) === $scope.gridDataSource.pageSize()) {
            $scope.allChecked = true;
          }

          return identifier;
        };

        $scope.$watch('pager', function (newValue) {
          $scope.$broadcast('page.changed', tipGridCollection.get($scope.widgetId), $scope.seq);
          if (angular.isDefined(tipGridCollection.get($scope.widgetId))) {
            var data = angular.copy(tipGridCollection.get($scope.widgetId).dataSource.view());
            angular.forEach(data, function (row) {
              var identifier = row[$scope.gridDataSource.options.schema.model.id];
              if ($scope.selectedCheckboxes[identifier]) {
                toggleSelectedRowClass(tipGridCollection.get($scope.widgetId), identifier, $scope.gridDataSource, 'add');
              }
            });
          }
          toggleAllChecked(newValue); // when page is changed
        }, true);

        $scope.checkAll = function () {
          var data = angular.copy(tipGridCollection.get($scope.widgetId).dataSource.view());
          var hasSubitems = data[0] && data[0].items;
          var pageData = hasSubitems ? getItemList(data) : data;

          angular.forEach(pageData, function (row) {
            var identifier = row[$scope.gridDataSource.options.schema.model.id];
            if ($scope.checkedPages[$scope.pager.page]) {
              delete $scope.selectedRows[identifier];
            } else if (!$scope.options.tipCheckboxEnabled || $scope.options.tipCheckboxEnabled(row)) {
              $scope.selectedRows[identifier] = row;
            }
          });
          $scope.checkedPages[$scope.pager.page] = !$scope.checkedPages[$scope.pager.page];
          toggleAllChecked($scope.pager);
        };

        $scope.uncheckAll = function () {
          $scope.allChecked = false;
          $scope.selectedRows = {};
        };

        $scope.selectAllRows = function () {
          $scope.checkAll();
        };

        $scope.deselectAllRows = function () {
          $scope.uncheckAll();
        };

        $scope.getSelectedRows = function () {
          return $scope.selectedCheckboxes;
        };

        $scope.checkRow = function (rowDataId) {
          var data = angular.copy(tipGridCollection.get($scope.widgetId).dataSource.view());
          var rowIndex = -1;
          var i = -1;

          angular.forEach(data, function (row) {
            i += 1;
            if (row[$scope.gridDataSource.options.schema.model.id] === rowDataId) {
              rowIndex = i;
            }
          });

          $scope.selectedRows[rowDataId] = data[rowIndex];
          return rowIndex;
        };

        $scope.uncheckRow = function (rowDataId) {
          delete $scope.selectedRows[rowDataId];
          $scope.allChecked = false;
        };

        $scope.disableCheckbox = function (rowDataId) {
          $scope.tipCheckboxUserDisabledArray[rowDataId] = true;
        };

        $scope.enableCheckbox = function (rowDataId) {
          delete $scope.tipCheckboxUserDisabledArray[rowDataId];
        };

        $scope.tipCheckboxUserEnabled = function (rowDataId) {
          return !$scope.tipCheckboxUserDisabledArray[rowDataId];
        };

        function toggleAllChecked (pager) {
          $scope.allChecked = $scope.checkedPages[pager.page];
        }

        function getItemList (data) {
          var itemList = [];
          angular.forEach(data, function (row) {
            angular.forEach(row.items, function (item) {
              itemList.push(item);
            });
          });
          return itemList;
        }
      },
      markRows: function ($scope) {
        if (angular.isDefined(tipGridCollection.get($scope.widgetId))) {
          var data = {};

          /* When grid grouped by some column, dataSource.view() returns grouped lines as seperate items.
                      We can get all visible items in grouped lines from grid._data */
          if (tipGridCollection.get($scope.widgetId).dataSource.group().length) {
            data = angular.copy(tipGridCollection.get($scope.widgetId)._data);
          } else {
            data = angular.copy(tipGridCollection.get($scope.widgetId).dataSource.view());
          }

          var checkedCounter = 0;
          var disabledRowsCounter = 0;
          angular.forEach(data, function (row) {
            var identifier = row[$scope.gridDataSource.options.schema.model.id];
            if ($scope.selectedCheckboxes[identifier]) {
              toggleSelectedRowClass(tipGridCollection.get($scope.widgetId), identifier, $scope.gridDataSource, 'add');
              checkedCounter += 1;
            }

            if (angular.isFunction($scope.options.tipCheckboxEnabled)) {
              !$scope.options.tipCheckboxEnabled(row) && disabledRowsCounter++;
            }
          });
          if (checkedCounter === data.length - disabledRowsCounter) {
            $scope.allChecked = true;
            $scope.checkedPages[$scope.pager.page] = true;
          } else {
            $scope.allChecked = false;
            $scope.checkedPages[$scope.pager.page] = false;
          }
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .filter('presetSorter', function () {
    return function (input) {
      if (angular.isDefined(input) && angular.isArray(input) && input.length > 0) {
        var result = [], len, i;

        angular.forEach(input, function (item) {
          if (item.userId === '00000000-0000-0000-0000-000000000000') {
            item.isSystem = true;
            item.isDefault = false;
          } else {
            item.isSystem = false;
          }
          if (item.isSystem) {
            result.unshift(item);
          } else if (item.isDefault) {
            result.push(item);
          }
        });

        angular.forEach(input, function (item) {
          if (!item.isDefault && !item.isSystem) {
            result.push(item);
          }
        });

        if (result[0].isSystem) {
          result[0].header = 'System presets';
        }
        for (i = 0, len = result.length - 1; i < len; i++) {
          if (result[i].isSystem && !result[i + 1].isSystem) {
            result[i + 1].header = 'Saved Grid Presets';
          }
        }

        return result;
      } else {
        return input;
      }
    };
  });

'use strict';

/**
 * @class tipUiVersion
 * @description
 * @member tipui.core
 * @namespace tipui.core.version
 *
 */

angular.module('tipui.core.version')
  .directive('tipPackagesVersion', function () {
    return {
      restrict: 'A',
      templateUrl: 'components/tipui/core/tipui-version/tipui-version-show.component/tipui-version-show.component.html',
      scope: {},
      controllerAs: 'vm',
      controller: function ($window, tipuiConfig, TIPUI_VERSION) {
        var vm = this;
        vm.showVersions = showVersion();
        vm.tipUIVersion = getTipUiVersion();
        vm.tipPortalVersion = getTipPortalVersion();
        vm.tipAAClientVersion = getAAClientVersion();

        function showVersion () {
          return tipuiConfig.showTipPackagesVersion;
        }

        function getTipUiVersion () {
          return (TIPUI_VERSION) ? 'v' + TIPUI_VERSION : 'version is not defined';
        }
        function getTipPortalVersion () {
          var portalVersion = $window.tip.portalUI && $window.tip.portalUI.version;
          return (portalVersion) ? 'v' + portalVersion : 'version is not defined';
        }
        function getAAClientVersion () {
          var aaClientVersion = $window.tip.aa && $window.tip.aa.version;
          return (aaClientVersion) ? 'v' + aaClientVersion : false;
        }
      }
    };
  });

'use strict';

/**
 * @class tipGridCollection
 * @description Service for handling created grids collection
 * @member tipui
 * @namespace tipui.core.grid
 */
angular.module('tipui.core.grid')
  .service('tipGridCollection', function (tipMessageBus, $timeout) {
    var service = {};
    service.grids = [];

    /**
		 * Generates a GUID string.
		 * @returns {String} The generated GUID.
		 * @example af8a8416-6e18-a307-bd9c-f2c947bbb3aa
		 * @author Slavik Meltser (slavik@meltser.info).
		 * @link http://slavik.meltser.info/?p=142
		 */
    function guid () {
      function _p8 (s) {
        var p = (Math.random().toString(16) + '000000000').substr(2, 8);
        return s ? '-' + p.substr(0, 4) + '-' + p.substr(4, 4) : p;
      }

      return _p8() + _p8(true) + _p8(true) + _p8();
    }

    /**
		 * @function get
		 * @description returns grid object by guid
		 * @member tipGridCollection
		 * @param {String} _guid_ - GUID
		 * @returns {GridObject} - Kendo Grid Object
		 */
    service.get = function (_guid_) {
      return service.grids[_guid_];
    };

    /**
		 * @function set
		 * @description adds grid object by guid to tipGridCollection.grids array
		 * @member tipGridCollection
		 * @param {kendoGrid} grid - kendo grid object
		 * @param {String} _guid_ - GUID key of kendo grid which is optional (if there is ned to set it manually otherwise guid changes dynamically)
		 * @returns {String} - GUID of new added grid object
		 */
    service.set = function (grid, _guid_) {
      if (angular.isUndefined(_guid_)) {
        _guid_ = guid();
      }
      service.grids[_guid_] = grid;
      $timeout(function () {
        tipMessageBus.publish({
          module: 'tipui',
          channel: 'tipui',
          topic: 'tipGridCollection.kendoWidgetCreated.' + _guid_,
          data: { widgetId: _guid_ }
        });
      }, 200);
      return _guid_;
    };

    /**
		 * @function getAll
		 * @description gets all grids from tipGridCollection.grids array
		 * @member tipGridCollection
		 * @returns {Array} - Of Kendo Grid Objects
		 */
    service.getAll = function () {
      return service.grids;
    };

    /**
		 * @function clean
		 * @description remove's grids from tipGridCollection.grids array
		 * @member tipGridCollection
		 */
    service.clean = function () {
      service.grids = [];
    };

    return service;
  });

'use strict';

/**
 * @class tipGridCommon
 * @description Service for common grid/treelist functions
 * @member tipui
 * @namespace tipui.core.grid
 */
angular.module('tipui.core.grid')
  .service('tipGridCommon', function ($compile) {
    var service = {
      /*
			 * Display ellipsis in column header for not fitting caption part
			 */
      toggleEllipsisInColumn: function (colTitleEl) {
        if (colTitleEl && colTitleEl[0]) {
          var ellipsisEl = colTitleEl.next('.ellipsis');
          colTitleEl = colTitleEl[0];

          if (ellipsisEl) {
            if ((colTitleEl.scrollHeight > colTitleEl.offsetHeight) || (colTitleEl.scrollWidth > colTitleEl.offsetWidth)) {
              ellipsisEl.show();
            } else {
              ellipsisEl.hide();
            }
          }
        }
      },
      /*
				Displays an error the a grid has the same columns
			*/
      checkDuplicateColumns: function (grid) {
        var columns;
        function findDuplicates (data, val) {
          var element = data[val];
          return data.filter(function (el, i) {
            return (el.title === element.title && i !== val);
          });
        }

        if (grid) {
          columns = grid.columns;
          for (var i = 0; i < columns.length; i++) {
            if (findDuplicates(columns, i).length > 0) {
              console.info('Warning! the grid has some columns with the same titles.');
              break;
            }
          }
        }
      },

      /*
			 * Display ellipsis in grid column headers for not fitting caption part
			 */
      toggleEllipsisInGrid: function (grid) {
        angular.element(grid.element).find('.col-header-title').each(function (i, colTitleEl) {
          service.toggleEllipsisInColumn(angular.element(colTitleEl));
        });
      },

      /*
			 * Get column by 'id' attribute from 'headerAttributes' collection
			 */
      getColumnById: function (id, columns) {
        return service.filterColumns(columns, function (column) {
          return column.headerAttributes.id == id; // compare with conversion until treelist has id of number type
        })[0];
      },

      /*
			 * Find column by predicate function
			 */
      filterColumns: function (columns, predicate) {
        var result = [];

        function iterateColumns (column) {
          if (predicate(column)) {
            result.push(column);
          }
          if (column.columns) {
            column.columns.forEach(iterateColumns);
          }
        }

        columns.forEach(iterateColumns);
        return result;
      },

      /*
			 * Finds last visible (hidden=false) column
			 * excludeLockedColumns - excludes locked=true columns if there's locked content in grid
			 */
      getLastVisibleColumn: function (grid, columns, excludeLockedColumns, hasLockedColumns) {
        if (angular.isUndefined(hasLockedColumns) || hasLockedColumns === null) {
          hasLockedColumns = (grid.lockedHeader) ? grid.lockedHeader.find('colgroup col').length > 0 : false;
        }

        for (var i = columns.length; --i >= 0;) {
          if (excludeLockedColumns && hasLockedColumns && columns[i].locked === true) {
            continue;
          }
          if (columns[i].hidden !== true) {
            if (columns[i].columns) {
              var lastColumn = service.getLastVisibleColumn(grid, columns[i].columns, excludeLockedColumns, hasLockedColumns);
              if (lastColumn) {
                return lastColumn;
              }
            } else {
              return columns[i];
            }
          }
        }
        return null;
      },

      /*
			 * Returns object in format { vertical: <boolean>, horizontal: <boolean> }
			 * indicating if grid content has scrollbars
			 */
      contentHasScrolls: function (gridContent) {
        if (gridContent.length) {
          var contentElement = gridContent.eq(0).find('.k-virtual-scrollable-wrap');
          if (!contentElement.length) {
            contentElement = gridContent;
          }

          if (contentElement.length) {
            return {
              vertical: contentElement.css('overflow') === 'scroll' || contentElement.css('overflowY') === 'scroll' || contentElement[0].scrollHeight > contentElement[0].clientHeight,
              horizontal: contentElement.css('overflowX') === 'scroll' || contentElement[0].scrollWidth > contentElement[0].clientWidth
            };
          }
        }

        return {
          vertical: false,
          horizontal: false
        };
      },

      applyInlineEditingAction: function ($scope) {
        var editNextRow,
          editableModeTemplate;

        $scope.inlineEditing = false;

        if ($scope.options.editable === 'inline' || // current Grid configuration || backwards compatible Treelist configuration
						((angular.isDefined($scope.options.editable) && $scope.options.editable.mode === 'inline'))// current Treelist configuration
        ) {
          var editableAction,
            gridInlineEditCallback = function (dataItem) {
              var row = $scope.grid.element.find('tr[data-uid=\'' + dataItem.uid + '\']'),
                isGrid = $scope.grid.options.name === 'Grid'; // not TreeList

              editNextRow = isGrid ? row.next() : $(row.find('~tr:visible')[0]);
              $scope.currentEditRow = row;
              editableModeTemplate = '<tr><td style="padding: 0px;" colspan="' + $scope.grid.columns.length + '"><div id="editableMode" class="grid-footer ng-scope"' +
										'width: 100%; border: 1px solid #00A3E0; border-width: 1px 0; z-index:5; padding-left: 0px; padding-right: 0px;">' +
										'<button class="btn btn-secondary" style="margin-right: 5px;" ng-click="cancelEditing()">Cancel</button>' +
										'<button class="btn btn-primary" ng-disabled="false" style="margin-right: 10px;" ng-click="saveEditing()" aria-disabled="false">Save Changes</button>' +
										'</div></td></tr>';

              $($scope.grid.element.find('.k-grid-content')).scroll(function () {
                var scrollLeft = $(this).scrollLeft();
                $('#editableMode').css({
                  'left': scrollLeft - 0.5
                });
              });

              $scope.uncheckAll();

              $scope.inlineEditing = true;
              angular.element($scope.grid.wrapper).closest('.grid').siblings('.grid-actions').find('a.btn').addClass('disabled');

              // editableModeTemplate = $compile(editableModeTemplate)($scope);
              editableModeTemplate = $(editableModeTemplate);
              $scope.currentEditRow = $scope.grid.element.find('tr[data-uid=\'' + dataItem.uid + '\']');
              $scope.currentEditRow.addClass('inline-editable-row');
              editableModeTemplate.insertAfter($scope.currentEditRow);
              $scope.grid.editRow(row);

              if (isGrid) {
                // need to compile template just for Grid, Treelist compile it in the process of adding row, calling refresh()
                editableModeTemplate = $compile(editableModeTemplate)($scope);
                $scope.changeNextRowPosition(editableModeTemplate.outerHeight() + 5);
              }
            };

          if (angular.isDefined($scope.options.editableAction)) {
            var configuredEditableAction = $scope.options.editableAction;
            editableAction = {
              title: configuredEditableAction.title,
              icon: configuredEditableAction.icon,
              callback: function (dataItem) {
                gridInlineEditCallback(dataItem);
                configuredEditableAction.callback(dataItem);
              }
            };
          } else {
            editableAction = {
              title: 'Edit',
              icon: '<span class=\'glyphish-pencil action-icon blue-grey icon-md\' />',
              callback: gridInlineEditCallback
            };
          }

          if (!$scope.options.actions) {
            $scope.options.actions = [];
          }
          $scope.options.tipActionColumnActive = true;
          $scope.options.actions.push(editableAction);
        }

        $scope.changeNextRowPosition = function (paddingTop) {
          var tds = editNextRow.children();
          for (var i = 0; i < tds.length; i++) {
            var td = angular.element(tds[i]);
            td.css({ 'padding-top': paddingTop });
          }
        };

        $scope.cancelEditing = function () {
          finishEditing();
          $scope.grid.cancelRow();
        };

        $scope.saveEditing = function () {
          var editor = ($scope.grid.options.name === 'Grid') ? $scope.grid.editable : $scope.grid.editor.editable;
          if (editor.validatable.validate()) {
            finishEditing();
            $scope.grid.saveRow();
          }
        };

        function finishEditing () {
          returnStateBeforeEditRow();
          editableModeTemplate.remove();
          $scope.currentEditRow = null;
        }

        function returnStateBeforeEditRow () {
          $scope.inlineEditing = false;
          angular.element($scope.grid.wrapper).closest('.grid').siblings('.grid-actions').find('a.btn').removeClass('disabled');
          $scope.currentEditRow.removeClass('inline-editable-row');

          $scope.changeNextRowPosition('');
        }
      },

      /*
			 * Kendo UI bug: multi-level locked-hidden columns are not updated properly by setOptions grid method
			 * force update by calling showColumn/hideColumn which make full update
			 */
      forceGridLockedContentRedraw: function (grid) {
        if (grid.lockedContent) {
          var lockedColumns = service.filterColumns(grid.columns,
            function (column) { return column.locked === true; });

          if (lockedColumns.length > 0) {
            // this will get hidden children that not marked as locked (but under locked parent)
            var hiddenColumns = service.filterColumns(lockedColumns,
              function (column) { return column.hidden === true && column.field; });

            // force grid update by show/hide column
            if (hiddenColumns.length > 0) {
              grid.showColumn(hiddenColumns[0]);
              grid.hideColumn(hiddenColumns[0]);
            }
          }
        }
      },

      applyMinMaxHeights: function (grid, minHeight, maxHeight) {
        if (!grid || !grid.wrapper || (!minHeight && !maxHeight)) {
          return;
        }

        var height = grid.wrapper.height();
        var innerHeight = grid.wrapper.innerHeight();
        var nonContentHeight = calculateNonContentHeight(grid);
        var innerMaxHeight;
        var innerMinHeight;

        if (maxHeight) {
          innerMaxHeight = maxHeight - (height - innerHeight);
          grid.wrapper.children('.k-grid-content, .k-grid-content-locked').css('max-height', innerMaxHeight - nonContentHeight);
        }
        if (minHeight) {
          innerMinHeight = minHeight - (height - innerHeight);
          grid.wrapper.children('.k-grid-content, .k-grid-content-locked').css('min-height', innerMinHeight - nonContentHeight);
        }
      }

    };

    return service;

    /* -------------------------------
		 * Local helper methods
		 * -------------------------------
		 */

    function calculateNonContentHeight (grid) {
      var otherElements = grid.wrapper.children().not('.k-grid-content, .k-grid-content-locked, .k-status');
      var otherElementsHeight = 0;

      otherElements.each(function () {
        otherElementsHeight += $(this).outerHeight();
      });

      return otherElementsHeight;
    }
  });

'use strict';

angular.module('tipui.core.grid')
  .factory('tipInitTaggableFilter', function () {
    function containsAll (needles, haystack) {
      for (var i = 0, len = needles.length; i < len; i++) {
        if ($.inArray(needles[i], haystack) === -1) {
          return false;
        }
      }
      return true;
    }

    return {
      init: function (e, tipGridTooltip) {
        var popup = e.container.data('kendoPopup'),
          dataSource = this.dataSource,
          field = e.field,
          column = this.columns.filter(function (obj) {
            return obj.field === e.field;
          })[0],
          dataSourceSelect = column && column.tipTaggableDatasource;

        var helpTextElement = e.container.children(':first').children(':first');
        helpTextElement.nextUntil(':has(.k-button)').remove();

        var element = $('<select></select>').insertAfter(helpTextElement).kendoMultiSelect({
          dataSource: dataSourceSelect,
          placeholder: 'Select value(s)...',
          dataTextField: 'name',
          dataValueField: 'id',
          autoClose: true,
          autoBind: false,
          suggest: true,
          change: changeSelected,
          animation: {
            close: {
              effects: 'fadeOut',
              duration: 300
            },
            open: {
              effects: 'fadeIn expand:vertical',
              duration: 300
            }
          }
        });

        var multiSelect = $(element).data('kendoMultiSelect');
        if (!column.tipTaggableRequired) {
          multiSelect.dataSource.fetch(function () {
            var multiDataOrig = this.data();
            // Read original data content
            var multiData = [];
            multiData.push({ id: '-Unassigned-', name: '-Unassigned-' });
            for (var i = 0; i < multiDataOrig.length; i++) {
              multiData.push({ id: multiDataOrig[i].id, name: multiDataOrig[i].name });
            }
            // insert new element into copy of multiselect data
            // Write back the modified data
            this.data(multiData);
          });
        }

        var inputField = e.container.find('.k-input');
        var swipe = $('<span class="k-icon k-cleanFormatting hidden" style="display: none;"></span>').insertAfter(inputField);
        swipe.click(function () {
          var multiSelect = $(element).data('kendoMultiSelect');
          multiSelect.value([]);
          multiSelect.close();
          multiSelect.dataSource.filter({});
          swipe.hide();
        });

        function changeSelected () {
          // Get selected options
          var values = this.value();
          if (values.length) {
            swipe.show();
            swipe.removeClass('hidden');
          } else {
            swipe.hide();
          }
          if ($.inArray('-Unassigned-', values) !== -1) {
            // If '-Unassigned-' is in the list
            // Remove other possibly selected options
            this.value('-Unassigned-');
            // Remove any option from the datasource
            this.dataSource.filter({ field: 'name', operator: 'eq', value: '-Unassigned-' });
          } else {
            // Clean filter
            this.dataSource.filter({});
          }
        }

        e.container.find('[type="submit"]').click(function (e) {
          e.preventDefault();
          e.stopPropagation();

          var editorValue = element.getKendoMultiSelect().value();
          // possible solution to cancel filter if values not set
          if (!editorValue.length) {
            // press clean button
            // $(e.target).next().click();
            // just close filter popup
            // popup.close();
            // just do nothing
            return;
          }

          var operator = function (item) {
            // check '-Unassigned-' state of row if selected
            if ((!editorValue.length || editorValue[0] === '-Unassigned-') && (!item || !item.length) || item === 'undefined') {
              return true;
            }
            // if filter not assigned (no values specified)
            if ((!item || !item.length) || item === 'undefined') {
              return false;
            }
            /*
						 var found = false;
						 for (var i = 0; i < editorValue.length; i++) {
						 item.forEach(function (elem) { found = found || (elem.id === editorValue[i]); });
						 }
						 */
            var itemArr = [];
            $.each(item, function (i, n) {
              itemArr.push(n.id);
            });
            return containsAll(editorValue, itemArr);
          };
          // get currently applied filters from the Grid.
          var currFilterObj = dataSource.filter();

          // get current set of filters, which is supposed to be array.
          // if the object we obtained above is null/undefined, set this to an empty array
          var currentFilters = currFilterObj ? currFilterObj.filters : [];

          // iterate over current filters array. if a filter for 'filterField' is already
          // defined, remove it from the array
          // once an entry is removed, we stop looking at the rest of the array.
          if (currentFilters && currentFilters.length > 0) {
            for (var i = 0; i < currentFilters.length; i++) {
              if (currentFilters[i].field === e.field) {
                currentFilters.splice(i, 1);
                break;
              }
            }
          }

          var filter = {
            field: field,
            operator: operator
          };

          currentFilters = currentFilters.filter(function (el) {
            return el.field !== filter.field;
          });
          currentFilters.push(filter);

          // finally, the currentFilters array is applied back to the Grid, using 'and' logic.
          dataSource.filter({ logic: 'and', filters: currentFilters });

          popup.close();
        });

        tipGridTooltip($('.k-multiselect-wrap'), '.k-button');
      }

    };
  });

'use strict';

/**
 * @class tipGridResize
 * @description Service for grid/column resizing
 * @member tipui
 * @namespace tipui.core.grid
 */
angular.module('tipui.core.grid')
  .constant('tipGridResizeState',
    {
      gridWindowResize: 1, // grid window resize, other changes in grid appearance
      startColumnResize: 2, // before column resize
      columnResizingFitColumns: 3 // fit columns in grid in column resizing
    }
  )
  .service('tipGridResize', function (tipGridCommon, tipGridResizeState, tipuiConfig, $timeout) {
    var service = {

      /*
			 * Last column resizing to fill grid window space:
			 * Sets default widths on columns, if missing
			 * Resets last column width if sum of all column widths fits into grid window
			 * Updates columns depending resize state
			 */
      adjustColumnWidths: function (grid, resizeState) {
        if (!grid || !grid.thead ||
					!grid.content || !grid.content[0]) { // non-scrollable grid not supported
          return;
        }

        if (!resizeState) { // default state
          resizeState = tipGridResizeState.gridWindowResize;
        }

        if (!tipGridCommon.getLastVisibleColumn(grid, grid.columns, true)) {
          return; // no supported content
        }

        var gridWidth = getGridContentWidth(grid);
        var columns = grid.columns;
        var columnsWidth;

        var colgroupHead = grid.thead.parent().find('colgroup col');
        var colgroupBody = grid.table.find('colgroup col');
        var colgroupFooter = (grid.footer) ? grid.footer.find('colgroup col') : null;
        var hasLockedColumns = (grid.lockedHeader) ? grid.lockedHeader.find('colgroup col').length > 0 : false;

        switch (resizeState) {
          case tipGridResizeState.startColumnResize:
          {
            removeLastWidth(grid);
            updateColumnWidths(columns, 0, hasLockedColumns, colgroupHead, colgroupBody, colgroupFooter);
            break;
          }
          case tipGridResizeState.columnResizingFitColumns:
          {
            // Set 'width' styles on tables
            setWidthStyle(grid.thead.parent(), gridWidth);
            setWidthStyle(grid.table, gridWidth);
            if (colgroupFooter) {
              setWidthStyle(grid.footer.find('colgroup').parent(), gridWidth);
            }

            updateColumnWidths(columns, 0, hasLockedColumns, colgroupHead, colgroupBody, colgroupFooter);
            break;
          }

          case tipGridResizeState.gridWindowResize:
          {
            setDefaultColumnWidths(columns, hasLockedColumns, tipuiConfig.gridDefaultsColumnWidth); // make sure all columns have width

            columnsWidth = getColumnsWidth(grid, hasLockedColumns);
            if (gridWidth > columnsWidth) {
              removeLastWidth(grid);
            }

            // set table width if all columns have widths
            // this reduce cursor jumping on column resize
            setWidthStyle(grid.thead.parent(), gridWidth > columnsWidth ? gridWidth : columnsWidth);
            setWidthStyle(grid.table, gridWidth > columnsWidth ? gridWidth : columnsWidth); // grid.table => grid.content
            var scrollableTable = angular.element(grid.content[0]);
            scrollableTable.scrollLeft(service.scrollPosition); // restore scroll position after other column resized and  restore last column width is restored

            if (colgroupFooter) {
              setWidthStyle(grid.footer.find('colgroup').parent(), gridWidth > columnsWidth ? gridWidth : columnsWidth);
            }

            updateColumnWidths(columns, 0, hasLockedColumns, colgroupHead, colgroupBody, colgroupFooter);

            /*
							 * While resizing LOCKED COLUMNS, Kendo does some logic just after columnResize event and than update DOM
							 * We need to wait DOM updating to have real header size to show/hide ellipsis
							 */
            $timeout(function () {
              tipGridCommon.toggleEllipsisInGrid(grid);
            }, 0);
            break;
          }
        }
      },
      scrollPosition: 0,

      /*
			 * Prevents resizing of columns
			 */
      preventColumnResize: function (grid, startColumnResizeEvent) {
        var th = $(startColumnResizeEvent.currentTarget).data('th');
        var column = tipGridCommon.getColumnById(th.attr('id'), grid.columns.concat());

        if (column && service.isFixedWidthColumn(column)) {
          startColumnResizeEvent.preventDefault();

          // Remove resizing styles
          $timeout(function () {
            grid.wrapper.removeClass('k-grid-column-resizing');
            $(document.body).add('.k-grid th').css('cursor', '');
          });
          return true;
        }
        return false;
      },

      /*
			 * Prevent reodering of reorderable=false columns,
			 * Set last column width (in case it's be moved in the middle)
			 */
      preventColumnReorder: function (e) {
        var columnsGroup = getColumnsGroup(e.column, e.sender.columns);
        var oldIndexInGroup = columnsGroup.indexOf(e.column);
        var lastColumn;
        var lastColumnWidth;

        if (e.column.reorderable === false ||
					columnsGroup[e.newIndex].reorderable === false) { // hidden columns counted
          $timeout(function () {
            e.sender.reorderColumn(oldIndexInGroup, e.column);
            service.adjustColumnWidths(e.sender);// need to update columns' width, if next column is hidden
          }, 0);
          return true; // prevented
        } else {
          lastColumn = tipGridCommon.getLastVisibleColumn(e.sender, e.sender.columns, true);
          if (lastColumn && !lastColumn.width || isNaN(parseInt(lastColumn.width))) {
            lastColumnWidth = service.calculateColumnWidth(e.sender, lastColumn); // remember calculated last column width before reorder
            if (lastColumnWidth) {
              lastColumn.width = lastColumnWidth;
              $timeout(function () { // wait for reoder to complete
                service.adjustColumnWidths(e.sender); // restore moved last column width, adjust last column width
              }, 0);
            }
          }
        }
        return false;
      },

      /*
			 * Get fixed width or calculate it (grid width - sum of all column widths)
			 * Note: based on logic that only one (last) column can have not specified width
			 */
      calculateColumnWidth: function (grid, column) {
        var gridWidth, hasLockedColumns, columnsWidth;

        if (column.width && !isNaN(column.width)) {
          return column.width;
        } else {
          if (!grid.content || !grid.content[0]) { // non-scrollable grid not supported
            return 0;
          }

          gridWidth = getGridContentWidth(grid);
          hasLockedColumns = (grid.lockedHeader) ? grid.lockedHeader.find('colgroup col').length > 0 : false;

          columnsWidth = getColumnsWidth(grid, hasLockedColumns);

          return gridWidth > columnsWidth ? gridWidth - columnsWidth : 0;
        }
      },

      /*
			 * Indicates if 'column' has predefined-fixed width
			 */
      isFixedWidthColumn: function (column) {
        return column.tipAction || column.tipCheckbox || column.tipFavorite || column.tipRadio;
      },
      /*
			 * Binds to column resizing events, defines handlers
			 */
      columnResizeBinder: function (grid) {
        if (!(grid && grid.options.resizable && grid.resizable)) {
          // avoiding some asynchronous behaviour
          return;
        }

        var resizedColumn;
        var resizedColumnsArr;
        var lastColumn;
        var lastColumnWidth;

        // remember horizontal scroll status from 'resize' event
        // treelist has incorrent table width when 'columnResize' is called (KendoUI problem)
        var hasHorizontalScroll;

        grid.resizable.bind('start', function handleResizeStart (e) {
          if (!service.preventColumnResize(grid, e)) {
            lastColumn = tipGridCommon.getLastVisibleColumn(grid, grid.columns, true);
            if (!lastColumn) {
              return; // no supported content
            }

            resizedColumn = tipGridCommon.getColumnById($(e.currentTarget).data('th').attr('id'), grid.columns);
            resizedColumnsArr = angular.copy(grid.columns.filter(function (el) {
              return resizedColumn.field === el.field;
            }));

            lastColumnWidth = null;
            if (lastColumn !== resizedColumn && lastColumn.width && !isNaN(parseInt(lastColumn.width))) {
              lastColumnWidth = lastColumn.width;
            }

            // reset last column width to avoid resize effect on other columns
            service.adjustColumnWidths(grid, tipGridResizeState.startColumnResize);
          }
        });

        grid.resizable.bind('resize', function handleResize (e) {
          if (!lastColumn) {
            return;
          }

          var gridContent = angular.element(grid.wrapper[0]).find('.k-grid-content');
          var scrolls = tipGridCommon.contentHasScrolls(gridContent);
          hasHorizontalScroll = scrolls.horizontal;

          if (grid.footer) {
            var footerTable = angular.element(grid.footer).find('.k-grid-footer-wrap table');
            if (footerTable.length > 0) {
              if (hasHorizontalScroll) {
                footerTable.removeClass('k-grid-footer-wrap-fixed-width');
              } else {
                footerTable.addClass('k-grid-footer-wrap-fixed-width');
              }
            }
          }

          // prevent shrinking of last column it already fits in grid (no scrollbar)
          if (resizedColumn === lastColumn) {
            if (e.x.delta <= 0 && !scrolls.horizontal) {
              resizedColumn.width = '';
              service.adjustColumnWidths(grid, tipGridResizeState.columnResizingFitColumns);
            }
          }
        });

        grid.bind('columnResize', function (e) {
          var column,
            resizedColumnWidth = e.newWidth;
          if (!lastColumn) {
            return;
          }
          // different case for grid/treelist
          if (angular.isArray(e.column)) {
            column = e.column.filter(function (el) {
              return resizedColumn.headerAttributes.id === el.headerAttributes.id;
            })[0];
          } else {
            column = e.column;
          }
          tipGridCommon.toggleEllipsisInColumn(
            angular.element('#' + e.sender.wrapper[0].id).find('#' + column.headerAttributes.id + ' .col-header-title'));

          if (resizedColumn !== lastColumn) {
            if (hasHorizontalScroll && lastColumnWidth) {
              lastColumn.width = lastColumnWidth; // restore last column width after other column resized
              // still need to restore scroll position after other column resized in adjustColumnWidths()
            }
            if (angular.isArray(e.column)) {
              if (e.column.length > 1) {
                grid.columns.forEach(function (el) {
                  if (el.headerAttributes.id === column.headerAttributes.id) {
                    el.width = resizedColumnWidth;
                  } else if (el.field === column.field) {
                    var elem = resizedColumnsArr.filter(function (rEl) {
                      return rEl.headerAttributes.id === el.headerAttributes.id;
                    });
                    el.width = elem[0].width;
                  }
                });
              }
            }
            service.adjustColumnWidths(grid); // update last column to restored or fit witdh

            hasHorizontalScroll = null;
            lastColumnWidth = null;
          } else {
            tipGridCommon.toggleEllipsisInGrid(grid);
          }
        });
      }
    };

    return service;

    /* -------------------------------
		 * Local helper methods
		 * -------------------------------
		 */

    /*
		 * Get client width of grid content
		 */
    function getGridContentWidth (grid) {
      if (grid && grid.content && grid.content.length > 0) {
        var contentElement = grid.content.eq(0).find('.k-virtual-scrollable-wrap');
        if (!contentElement.length) {
          contentElement = grid.content;
        }
        return contentElement[0].clientWidth;
      }
      return 0;
    }

    /*
		 * Removes 'width' style if it exists on element
		 */
    function setWidthStyle (elem, width) {
      if (elem) {
        if (!width && elem.attr('style')) { // reset in case inline style
          elem.css('width', '');
        } else {
          elem.css('width', width);
        }
      }
    }

    /*
		 * Set width to all the columns (from options or default)
		 */
    function setDefaultColumnWidths (columns, checkLockedColumns, defaultWidth) {
      for (var i = 0; i < columns.length; i++) {
        if (checkLockedColumns && columns[i].locked === true) {
          continue; // skip locked content
        }

        if (columns[i].columns) {
          setDefaultColumnWidths(columns[i].columns, checkLockedColumns, defaultWidth);
        } else {
          if (!columns[i].width || isNaN(parseInt(columns[i].width)) || columns[i].width === 0) {
            columns[i].width = defaultWidth;
          }
        }
      }
    }

    /*
		 * Calculate sum of column widths (which have it specified)
		 */
    function getColumnsWidth (grid, checkLockedColumns) {
      var columnsWidth = grid.columns.map(localExtractWidths).reduce(localCalculateWidth, 0) + getSpecialColumnsWidth(grid);
      return columnsWidth;

      function localExtractWidths (current) {
        if (current.hidden === true) {
          return 0;
        }

        if (checkLockedColumns && current.locked === true) {
          return 0; // skip locked content
        }

        if (current.columns) {
          return current.columns.map(localExtractWidths);
        }

        if (current.width && !isNaN(parseInt(current.width))) {
          return current.width;
        }

        return 0;
      }

      function localCalculateWidth (total, current) {
        if (Array.isArray(current)) {
          return total + current.reduce(localCalculateWidth, 0);
        }

        return total + current;
      }
      /*
      * Get width of special purpose columns (hierarchy, group),
      * columns that are not in grid.columns, but are in actual grid table
      */
      function getSpecialColumnsWidth (grid) {
        var result = 0;
        var colsHeader = grid.thead.parent().find('colgroup col');
        var thsHeader = grid.thead.find('tr').first().find('th'); // top row of header

        for (var i = 0; i < colsHeader.length; i++) {
          if ((colsHeader.eq(i).hasClass('k-group-col') || colsHeader.eq(i).hasClass('k-hierarchy-col')) &&
          !isNaN(parseInt(thsHeader[i].offsetWidth))) {
            result += thsHeader[i].offsetWidth;
          } else {
            break; // assume them always go first
          }
        }
        return result;
      }
    }

    /*
		 * Removes 'width' property value of last visible column
		 */
    function removeLastWidth (grid) {
      var lastColumn = tipGridCommon.getLastVisibleColumn(grid, grid.columns, true);
      if (lastColumn) {
        if (angular.isDefined(lastColumn.width) && !service.isFixedWidthColumn(lastColumn)) {
          service.scrollPosition = angular.element(grid.content[0]).scrollLeft(); // copy scroll position value to apply it after restore lastColumn.width
          lastColumn.width = 0;
          return true;
        }
      }
      return false;
    }

    /*
		 * Updates grid <col> elements width from 'columns' collection
		 * Number of <col> elements can be bigger that 'columns' because grid can have additional purpose columns
		 * Starting 'colIndex' should be 0
		 */
    function updateColumnWidths (columns, colIndex, checkLockedColumns, colsHeader, colsBody, colsFooter) {
      for (var i = 0; i < columns.length; i++) {
        if (checkLockedColumns && columns[i].locked === true) {
          continue; // skip locked content
        }

        if (!columns[i].hidden) {
          if (columns[i].columns) {
            colIndex = updateColumnWidths(columns[i].columns, colIndex, checkLockedColumns, colsHeader, colsBody, colsFooter);
          } else {
            while (colsHeader.eq(colIndex).hasClass('k-group-col') ||
							colsHeader.eq(colIndex).hasClass('k-hierarchy-col')) {
              colIndex++;
              if (colIndex === colsHeader.length) {
                return;
              }
            }

            if (!columns[i].width) {
              columns[i].width = '';
            }

            colsHeader.eq(colIndex).width(columns[i].width);
            colsBody.eq(colIndex).width(columns[i].width);
            if (colsFooter && colsFooter.length > 0) {
              colsFooter.eq(colIndex).width(columns[i].width);
            }

            colIndex++;
          }
        }
      }
      return colIndex;
    }

    /*
		 * Get group of columns where given 'column' is defined
		 * Searching from top level 'columns' collection
		*/
    function getColumnsGroup (column, columns) {
      for (var idx = 0; idx < columns.length; idx++) {
        if (columns[idx] === column) {
          return columns;
        }
        if (columns[idx].columns) {
          var _columns = getColumnsGroup(column, columns[idx].columns);
          if (_columns) {
            return _columns;
          }
        }
      }
      return null;
    }
  });

'use strict';

angular.module('tipui.core.grid')
  .service('tipGridTooltip', function () {
    return function (element, filter) {
      return element.kendoTooltip({
        autoHide: true,
        filter: filter,
        callout: false,
        content: function (e) {
          var target = e.target,
            tooltip = e.sender,
            tooltipText = '';

          if (isEllipsisActive(target[0])) {
            tooltipText = ($(target).find(':first-child').get(0) && $(target).find(':first-child').get(0).innerText) || $(target).text();
          }

          tooltip.popup.unbind('open');

          tooltip.popup.bind('open', function (arg) {
            tooltip.refreshTooltip = false;

            if (!isEllipsisActive(target[0])) {
              arg.preventDefault();
            } else if (tooltipText !== ($(target).find(':first-child').text() || $(target).text())) {
              tooltip.refreshTooltip = true;
            }
          });

          return tooltipText;
        },
        show: function () {
          if (this.refreshTooltip) {
            this.refresh();
          }
        }
      }).data('kendoTooltip');
    };
  });

// determanes if text has ellipsis
function isEllipsisActive (e) {
  return e.offsetWidth + 2 < e.scrollWidth;
}

'use strict';

/**
 * @function widgetService
 * @memberOf 'tipui.core.grid'
 * @description This is the grid widget service
 */
angular.module('tipui.core.grid').factory('widgetService', ['$http', 'tipuiConfig', function ($http, tipuiConfig) {
  return {
    /**
		 * Get widget presets for user
		 * @param {string} widgetID - Widget ID
		 */
    getPresets: function (widgetID) {
      return $http({
        method: 'GET',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/widget/' + widgetID,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Get single grid preset
		 * @param {string} userID - User ID
		 * @param {string} widgetID - Widget ID
		 * @param {string} presetName - Preset Name
		 */
    getPreset: function (userID, widgetID, presetName) {
      return $http({
        method: 'GET',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/userid/' + userID + '/widgetid/' + widgetID + '/name/' + presetName,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Get single preset data
		 * @param {string} presetId - Preset Id
		 */
    getPresetData: function (presetId) {
      return $http({
        method: 'GET',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/' + presetId,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Create or update preset
		 * @param {string} userID - User ID
		 * @param {string} widgetID - Widget ID
		 * @param {string} presetName - Preset Name
		 * @param {string} jsondata - Grid object
		 * @param {boolean} isDefault - Marks preset as default
		 */
    setPresetData: function (presetId, widgetID, presetName, jsondata, isDefault) {
      isDefault = isDefault || false;

      var postData = {
        'id': presetId,
        'widgetid': widgetID,
        'name': presetName,
        'jsondata': jsondata,
        'isDefault': isDefault
      };
      return $http({
        method: 'POST',
        data: postData,
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Update existing preset
		 * @param {string} presetId - Preset Id
		 * @param {string} jsonData - Grid object
		 */
    updatePresetData: function (presetId, jsonData) {
      var postData = {
        'Id': presetId,
        'jsonData': jsonData
      };
      return $http({
        method: 'POST',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/update/',
        data: postData,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Delete existing preset
		 * @param {string} presetId - Preset Id
		 */
    deletePresetData: function (presetId) {
      return $http({
        method: 'POST',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/' + presetId + '/delete',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },
    /**
		 * Set preset as global default
		 * @param {string} presetId - Preset Id
		 */
    setToGlobal: function (presetId) {
      return $http({
        method: 'POST',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/default/' + presetId + '/true',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    },

    /**
		 * Set preset as local default
		 * @param {string} presetId - Preset Id
		 */
    setToLocal: function (presetId, isDefault) {
      return $http({
        method: 'POST',
        async: true,
        url: tipuiConfig.tipCorePresetsEndpoint + '/default/' + presetId + '/' + isDefault,
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        'withCredentials': true
      });
    }
  };
}]);

'use strict';

/**
 * @class tipPresetsCollection
 * @description Service for handling created presets collection
 * @member tipui
 * @namespace tipui.core.grid
 */
angular.module('tipui.core.grid')
  .service('tipPresetsCollection', function () {
    var service = {};
    var userPresets = {};
    var systemPresets = {};
    var selectedPreset = {};
    var systemDefault = {};

    /**
	 * @function getSystemDefaultPreset
	 * @description returns system default preset from grid configuration options for given grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _module_ - Module name
	 * @param {String} _guid_ - GUID
	 * @returns {preset} - Preset object
	 */

    service.getSystemDefaultPreset = function (_module_, _guid_) {
      if (angular.isUndefined(systemDefault[_module_])) {
        systemDefault[_module_] = {};
      }
      if (angular.isUndefined(systemDefault[_module_][_guid_])) {
        systemDefault[_module_][_guid_] = null;
      }
      return systemDefault[_module_][_guid_];
    };

    /**
	 * @function setSystemDefaultPreset
	 * @description sets system default preset for given grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _module_ - Module name
	 * @param {String} _guid_ - GUID
	 * @param {preset} _preset_ - System default preset object
	 */

    service.setSystemDefaultPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(systemDefault[_module_])) {
        systemDefault[_module_] = {};
      }
      if (angular.isUndefined(systemDefault[_module_][_guid_])) {
        systemDefault[_module_][_guid_] = null;
      }
      _preset_.type = 'system';
      systemDefault[_module_][_guid_] = _preset_;
    };

    /**
	 * @function getSelectedPreset
	 * @description returns selected preset for given grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _module_ - Module name
	 * @param {String} _guid_ - GUID
	 * @returns {preset} - Preset object
	 */

    service.getSelectedPreset = function (_module_, _guid_) {
      if (angular.isUndefined(selectedPreset[_module_])) {
		    selectedPreset[_module_] = {};
      }
      if (angular.isUndefined(selectedPreset[_module_][_guid_])) {
        selectedPreset[_module_][_guid_] = null;
      }
      return selectedPreset[_module_][_guid_];
    };

    /**
	 * @function setSelectedPreset
	 * @description sets selected preset for given grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _module_ - Module name
	 * @param {String} _guid_ - GUID
	 * @param {preset} _preset_ - Preet object
	 */

    service.setSelectedPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(selectedPreset[_module_])) {
        selectedPreset[_module_] = {};
      }
      if (angular.isUndefined(selectedPreset[_module_][_guid_])) {
        selectedPreset[_module_][_guid_] = null;
      }
      selectedPreset[_module_][_guid_] = _preset_;
    };

    /**
	 * @function getSystemPresets
	 * @description returns array of presets for given grid GUID
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @returns [presets] - Array of presets objects
	 */

    service.getSystemPresets = function (_module_, _guid_) {
      if (angular.isUndefined(systemPresets[_module_])) {
        systemPresets[_module_] = {};
      }
      if (angular.isUndefined(systemPresets[_module_][_guid_])) {
        systemPresets[_module_][_guid_] = [];
      }
      return systemPresets[_module_][_guid_];
    };

    /**
	 * @function addSystemPresets
	 * @description add's system presets to presets collection by grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param [presets] _presets_ - Presets objects array
	 */

    service.addSystemPresets = function (_module_, _guid_, _presets_) {
      if (angular.isUndefined(systemPresets[_module_])) {
        systemPresets[_module_] = {};
      }
      if (angular.isUndefined(systemPresets[_module_][_guid_])) {
        systemPresets[_module_][_guid_] = [];
      }
      angular.forEach(_presets_, function (element, index, array) {
        array[index].type = 'system';
      });
      systemPresets[_module_][_guid_] = _presets_;
    };

    /**
	 * @function addSystemPreset
	 * @description add's system preset to presets collection by grid GUID and module name to the fron of system presets list
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {preset} _preset_ - Preset object
	 */

    service.addSystemPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(systemPresets[_module_])) {
        systemPresets[_module_] = {};
      }
      if (angular.isUndefined(systemPresets[_module_][_guid_])) {
        systemPresets[_module_][_guid_] = [];
      }
      systemPresets[_module_][_guid_].unshift(_preset_);
    };

    /**
	 * @function removeSystemPreset
	 * @description remove's system preset from presets collection by grid GUID, module name and index from system presets list
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {Integer} _index_ - Preset index
	 */

    service.removeSystemPreset = function (_module_, _guid_, _index_) {
      if (angular.isUndefined(systemPresets[_module_])) {
        systemPresets[_module_] = {};
      }
      if (angular.isUndefined(systemPresets[_module_][_guid_])) {
        systemPresets[_module_][_guid_] = [];
      }
      if (systemPresets[_module_][_guid_].length !== 0 && systemPresets[_module_][_guid_].length <= _index_ + 1) { systemPresets[_module_][_guid_].splice(_index_, 1); }
    };

    /**
	 * @function updateSystemPreset
	 * @description update's system preset in presets collection by grid GUID, module name and index in system presets list
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {Integer} _index_ - Preset index
	 * @param {preset} _preset_ - Preset object
	 */

    service.updateSystemPreset = function (_module_, _guid_, _index_, _preset_) {
      if (angular.isUndefined(systemPresets[_module_])) {
        systemPresets[_module_] = {};
      }
      if (angular.isUndefined(systemPresets[_module_][_guid_])) {
        systemPresets[_module_][_guid_] = [];
      }
      if (angular.isDefined(systemPresets[_module_][_guid_][_index_])) {
        systemPresets[_module_][_guid_][_index_] = _preset_;
      }
    };

    /**
	 * @function addUserPresets
	 * @description add's user presets to presets collection by grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param [presets] _presets_ - Presets objects array
	 */

    service.addUserPresets = function (_module_, _guid_, _presets_) {
      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = {};
      }
      userPresets[_module_][_guid_] = _presets_;
    };
    /**
	 * @function addUserPreset
	 * @description add's user preset to presets collection by grid GUID and module name
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {preset} _preset_ - Preset object
	 */

    service.addUserPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = [];
      }
      userPresets[_module_][_guid_].push(_preset_);
    };
    /**
	 * @function deleteUserPreset
	 * @description delete user preset from presets collection by grid GUID and module name and preset id
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {preset} _preset_ - Preset object
	 */

    service.deleteUserPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = [];
      }
      userPresets[_module_][_guid_].forEach(function (element, index, array) {
        if (element.id === _preset_.id) {
          array.splice(index, 1);
        }
      });
    };
    /**
	 * @function setUserDefaultPreset
	 * @description sets user default preset by grid GUID and module name and preset id
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {preset} _preset_ - Preset object
	 */

    service.setUserDefaultPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = [];
      } else {
        /* Unseting previous default preset */
        userPresets[_module_][_guid_].forEach(function (element) {
          if (element.isDefault === true) {
            element.isDefault = false;
          }
        });
        /* Setting new default preset */
        userPresets[_module_][_guid_].forEach(function (element) {
          if (element.id === _preset_.id) {
            element.isDefault = true;
          }
        });
      }
    };
    /**
	 * @function unsetUserDefaultPreset
	 * @description unsets user default preset by grid GUID and module name and preset id
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @param {preset} _preset_ - Preset object
	 */

    service.unsetUserDefaultPreset = function (_module_, _guid_, _preset_) {
      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = [];
      } else {
        /* Unsetting default preset */
        userPresets[_module_][_guid_].forEach(function (element) {
          if (element.id === _preset_.id) {
            element.isDefault = false;
          }
        });
      }
    };
    /**
	 * @function getUserDefaultPreset
	 * @description gets user default preset by grid GUID and module name and preset id
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @param {String} _module_ - Module name
	 * @return {preset} - Preset object
	 */

    service.getUserDefaultPreset = function (_module_, _guid_) {
      var userDefaultPreset = null;

      if (angular.isUndefined(userPresets[_module_])) {
        userPresets[_module_] = {};
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        userPresets[_module_][_guid_] = [];
      } else {
        userPresets[_module_][_guid_].forEach(function (element) {
          if (element.isDefault === true) {
            userDefaultPreset = element;
          }
        });
        return userDefaultPreset;
      }
    };

    /**
	 * @function getSystemPresets
	 * @description returns array of presets for given grid GUID
	 * @member tipPresetsCollection
	 * @param {String} _guid_ - GUID
	 * @returns [presets] - Array of presets objects
	 */

    service.getUserPresets = function (_module_, _guid_) {
      if (angular.isUndefined(userPresets[_module_])) {
        return null;
      }
      if (angular.isUndefined(userPresets[_module_][_guid_])) {
        return null;
      }
      return userPresets[_module_][_guid_];
    };

    return service;
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerBatchActions', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-batch-actions.html',
      link: function ($scope, element) {
        var panel = element.find('.batch-actions.id-' + $scope.$id);
        $(panel).dragging({
          dragAxis: 'y'
        });
      },
      scope: {
        counterTemplate: '=',
        actions: '=',
        selectedItems: '=',
        mostRecentService: '=?',
        refreshGrid: '=?',
        gridDataSource: '=?',
        inlineInput: '@?'
      },
      controller: function ($scope, $rootScope, $timeout) {
        var sequence = [];
        var tableBody = {};
        var table = {};
        // $scope.$watch('selectedItems', function () {
        //    stateChanged();
        // }, true);
        $scope.newInlineValue = '';

        var deleteSelectedItems = function () {
          angular.forEach($scope.selectedItems, function (value, key) {
            delete $scope.selectedItems[key];
          });
          sequence = [];
          $scope.newInlineValue = '';
        };
        $scope.showInlineInput = false;

        $scope.confirm = function (action) {
          $scope.selectedAction = action;
          $scope.showInlineInput = false;
          $scope.counterMessage = getCounterMessage();
          $timeout(function () {
            $scope.showInlineInput = true;
          }, 200);
        };

        $scope.applyAction = function () {
          if (!$scope.isApplyEnabled()) {
            return;
          }
          $scope.selectedAction.applyAction($scope.selectedItems,
            function () {
              if (angular.isDefined($scope.mostRecentService)) {
                var rows = getSelectedItems();
                $scope.mostRecentService.addRows(rows);
                if ($scope.refreshGrid) {
                  $scope.mostRecentService.fetchRows($scope.gridDataSource);
                }
              }
              deleteSelectedItems();
            }, function () {
              deleteSelectedItems();
            },
            $scope.newInlineValue);
        };

        $scope.cancel = function () {
          deleteSelectedItems();
        };

        $scope.isApplyEnabled = function () {
          return (angular.isDefined($scope.selectedAction) && Object.keys($scope.selectedItems).length > 1);
        };

        $scope.$on('page.changed', function (e, grid, seq) {
          sequence = seq;
          table = grid;
          tableBody = table.tbody;
          dragPanel();
        });

        $scope.$on('selectedRows.changed', function (e, grid, seq) {
          sequence = seq;
          table = grid;
          tableBody = table.tbody;
          $scope.counterMessage = getCounterMessage();
          dragPanel();
        });

        function getCounterMessage () {
          var message;
          if (angular.isDefined($scope.selectedAction)) {
            message = $scope.selectedAction.actionNotice;
          } else {
            message = $scope.counterTemplate;
          }
          if (message === '' || !angular.isDefined(message)) {
            return '';
          }
          return message.replace(new RegExp('~##counter##~', 'g'), Object.keys($scope.selectedItems).length);
        }

        function dragPanel () {
          var panel = angular.element('.batch-actions.id-' + $scope.$id);
          if (!angular.isDefined(panel) || !angular.isDefined(panel[0])) {
            return;
          }
          var panelOffsetHeight = panel[0].offsetHeight;
          var panelOffsetTop = panel[0].offsetTop;
          var offset = calculateOffsetTopForPanel(panelOffsetHeight, panelOffsetTop);
          if (offset > 0) {
            panel.css('top', offset);
          }
        }

        function calculateOffsetTopForPanel (panelOffsetHeight, panelOffsetTop) {
          var row = getLastSelectedRow();
          if (!angular.isDefined(row)) {
            row = getLastRow();
            if (row.offsetTop > panelOffsetTop) {
              return 0;
            }
          }

          var tableOffsetTop = row.offsetParent.offsetParent.offsetTop;
          if (row.parentElement.rows[0].offsetHeight < 50) {
            tableOffsetTop -= 10;
          }

          if (areAllRowsSelected()) {
            var dif = tableBody[0].rows[0].offsetHeight;
            if (dif > 50) {
              dif = dif * 0.5;
            }
            return tableOffsetTop + dif;
          }

          if (isLastRow(row)) {
            return tableOffsetTop + row.offsetTop - row.offsetHeight;
          }

          return tableOffsetTop + row.offsetTop + panelOffsetHeight;
        }

        function getLastSelectedRow () {
          var identifier = sequence[sequence.length - 1];
          var item = $scope.selectedItems[identifier];
          if (!angular.isDefined(item)) {
            return item;
          }

          var lastRow;
          angular.forEach(tableBody.find('tr:not(.k-detail-row tr)'), function (row) {
            var dataItem = table.dataItem(row);
            if (dataItem !== undefined && dataItem.id + '' === identifier) {
              lastRow = row;
            }
          });
          return lastRow;
        }

        function getLastRow () {
          return tableBody[0].rows[tableBody[0].rows.length - 1];
        }

        function isLastRow (row) {
          var lastRow = getLastRow();
          return (row.rowIndex === lastRow.rowIndex);
        }

        function areAllRowsSelected () {
          var selectedRowsCount = Object.keys($scope.selectedItems).length;
          var tableRowsCount = $(tableBody[0]).find(' > tr:not(.k-detail-row)').length;
          return (selectedRowsCount === tableRowsCount);
        }

        function getSelectedItems () {
          return Object.keys($scope.selectedItems).map(function (key) {
            return $scope.selectedItems[key];
          });
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerColumn', ['tipuiConfig', 'tipMessageBus', function (tipuiConfig, tipMessageBus) {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-column.html',
      scope: {
        widgetId: '='
      },
      controller: function ($scope, tipGridCollection, tipPresetsCollection, $interval) {
        var originalPreset = null;
        var originalOptions = null;
        var ITEMS_PER_COLUMN = tipuiConfig.gridDefaultsManagers.ITEMS_PER_COLUMN;
        var ITEMS_PER_GROUP_ROW = tipuiConfig.gridDefaultsManagers.ITEMS_PER_GROUP_ROW;
        var cachedColumns = [];
        $scope.selectedPreset = {};
        $scope.decoupledColumns = [];
        $scope.groupModeEnabled = $scope.$parent.options.columnGroups && Array.isArray($scope.$parent.options.columnGroups);

        /* Support for column manager when presets manager is switched off */
        if (!$scope.$parent.options.toolbarButtons.presetsManager) {
          if (angular.isDefined(tipGridCollection.get($scope.widgetId))) {
            updateManagerColumns();
          } else {
            var offInterval = $interval(function () {
              if (angular.isDefined(tipGridCollection.get($scope.widgetId))) {
                updateManagerColumns();
                $interval.cancel(offInterval);
              }
            }, 100);
          }
        }

        function updateManagerColumns () {
          originalOptions = angular.isDefined(tipGridCollection.get($scope.widgetId).getOptions) ? tipGridCollection.get($scope.widgetId).getOptions() : tipGridCollection.get($scope.widgetId).options;
          delete originalOptions.$angular;
          var preset = {
            name: 'System Default',
            widgetId: $scope.widgetId,
            jsonData: originalOptions
          };
          $scope.selectedPreset = angular.copy(preset);
          $scope.selectedPreset.jsonData.columns = $scope.selectedPreset.jsonData.columns.filter(function (column) {
            // Expansion, Selection, Action, Favorite
            return column.title !== 'Actions' || column.title !== 'Selection' ||
                column.title !== 'Expansion' || column.title !== 'Favorite';
          });
          //
          calculateDecoupledColumns();
        }

        $scope.$on('data-source-change', function () {
          if (angular.isDefined(tipGridCollection.get($scope.widgetId))) { // sometimes change happen before widget is created
            updateColumnsState();
          }
        });
        $scope.$on('tip-preset-changed', function () {
				    if (tipPresetsCollection.getSelectedPreset(tipuiConfig.currentModule.title, $scope.widgetId)) {
            $scope.decoupledColumns = [];
            originalPreset = tipPresetsCollection.getSelectedPreset(tipuiConfig.currentModule.title, $scope.widgetId);
            $scope.selectedPreset = angular.copy(originalPreset);
            if (angular.isDefined($scope.selectedPreset.type) && $scope.selectedPreset.type === 'system') {
              if (angular.isDefined(tipGridCollection.get($scope.widgetId))) { $scope.selectedPreset.jsonData = tipGridCollection.get($scope.widgetId).getOptions(); }
            }
            $scope.selectedPreset.jsonData.columns = $scope.selectedPreset.jsonData.columns.filter(function (column) {
              return angular.isUndefined(column.reorderable) || column.reorderable === true;
            });
            calculateDecoupledColumns();
          }
        });

        tipMessageBus.subscribe({
          module: 'tipui',
          channel: 'tipui',
          topic: 'grid.columns.changed',
          callback: function (envelope, data) {
            updateColumnsState();
          }
        });

        $scope.checkboxClick = function (item) {
          var columns = tipGridCollection.get($scope.widgetId).columns;
          var itemColumn = findIteminCollection(columns, item);

          if (item.hidden) {
            tipGridCollection.get($scope.widgetId).hideColumn(itemColumn);
          } else {
            tipGridCollection.get($scope.widgetId).showColumn(itemColumn);
          }
          updateColumnsState();

          function findIteminCollection (columns, item) {
            for (var i in columns) {
              if (columns[i].headerAttributes.id === item.headerAttributes.id) {
                return columns[i];
              }
              if (columns[i].columns) {
                var matchedSubcolumn = findIteminCollection(columns[i].columns, item);
                if (matchedSubcolumn.headerAttributes) { return matchedSubcolumn; }
              }
            }
            return {};
          }
        };

        function updateColumnsState () {
          var columns = extractColumns(tipGridCollection.get($scope.widgetId).columns);

          angular.forEach(columns, function (column) {
            angular.forEach(cachedColumns, function (cachedColumn) {
              if (column.headerAttributes.id === cachedColumn.headerAttributes.id) {
                cachedColumn.hidden = column.hidden;
              }
            });
          });
        }

        function calculateDecoupledColumns () {
          cachedColumns = [];
          if (!$scope.groupModeEnabled) {
            splitColsByColumn();
          } else {
            splitColsByColumnGroup();
          }
        }

        function extractColumns (columns) {
          var result = [];
          angular.forEach(columns, function (column) {
            if (angular.isDefined(column.field)) {
              result.push(angular.copy(column));
            }
            if (column.columns && column.columns.length) {
              result.push.apply(result, extractColumns(column.columns));
            }
          });
          return result;
        }

        function splitColsByColumn () {
          var columns = extractColumns($scope.selectedPreset.jsonData.columns);
          cachedColumns = columns;
          for (var i = 0; i < columns.length; i += ITEMS_PER_COLUMN) {
            var ul = columns.slice(i, i + ITEMS_PER_COLUMN);
            $scope.decoupledColumns.push(ul);
          }
        }

        function splitColsByColumnGroup () {
          var columns = extractColumns($scope.selectedPreset.jsonData.columns);
          cachedColumns = columns;
          angular.forEach($scope.$parent.options.columnGroups, function (columnGroup) {
            var groupColumns = columns.filter(function (column) {
              return column.group === columnGroup.key;
            });
            addDecoupledColumn(groupColumns, columnGroup.label);
          });
          addUngroupedCols();
        }

        function addUngroupedCols () {
          var groupColumns = $scope.selectedPreset.jsonData.columns.filter(function (column) {
            return !column.group || $scope.$parent.options.columnGroups.filter(function (columnGroup) {
						    return columnGroup.key === column.group;
            }).length === 0;
          });
          addDecoupledColumn(groupColumns, 'Other');
        }

        function addDecoupledColumn (groupColumns, label) {
          if (groupColumns.length > 0) {
            var decoupledColumn = {
              groupName: label,
              children: groupColumns.reduce(function (columns, item, index) {
                var row = Math.floor(index / ITEMS_PER_GROUP_ROW);
                if (!columns[row]) {
								    columns[row] = [];
                }
                columns[row].push(item);
							    return columns;
              }, [])
            };
            $scope.decoupledColumns.push(decoupledColumn);
          }
        }
      }
    };
  }]);

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerExportFile', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-export-file.html',
      controller: function ($scope, tipGridCollection) {

        $scope.binded = false;

        $scope.exportExcel = function () {
          if (!$scope.binded) {
            $scope.$parent.grid.bind("excelExport", function (e) {
              e.workbook.sheets[0].rows.forEach(function (row) {
                if (row.type === 'data') {
                  for (var i = 0; i < row.cells.length; i++) {
                    if (typeof row.cells[i].value === "string") {
                      if (row.cells[i].value.startsWith('=') || row.cells[i].value.startsWith('-') ||  
                      row.cells[i].value.startsWith('+') ||row.cells[i].value.startsWith('@')) {
                        row.cells[i].value = '\'' + row.cells[i].value;
                      }
                    }
                  }
                }
              });
            });

            $scope.binded = true;
          }
          $scope.$parent.grid.saveAsExcel();
          $scope.$parent.disableExportButtons(true);
          $scope.$parent.showLoadingSpinner(true);
        };

        $scope.exportPDF = function () {
          tipGridCollection.get($scope.widgetId).saveAsPDF();
          $scope.$parent.disableExportButtons(true);
          $scope.$parent.showLoadingSpinner(true);
        };

        $scope.isExportAllowed = function () {
          return $scope.$parent.exportAllowed;
        };

        $scope.export = function (item) {
          if (item.callbackFunction) {
            item.callbackFunction($scope.$parent.grid.dataSource, function () { });
          }
        };

        $scope.isDefaultExcelExportShown = function () {
          if ($scope.$parent.options.export && $scope.$parent.options.export.defaults) {
            return angular.isDefined($scope.$parent.options.export.defaults.excel) ? $scope.$parent.options.export.defaults.excel : true;
          }
          return true;
        };

        $scope.isDefaultPdfExportShown = function () {
          if ($scope.$parent.options.export && $scope.$parent.options.export.defaults) {
            return angular.isDefined($scope.$parent.options.export.defaults.pdf) ? $scope.$parent.options.export.defaults.pdf : true;
          }
          return true;
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerExportSubFile', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-export-sub-file.html',
      controller: function ($scope) {
        $scope.exportSubGridExcel = function (masterRowId) {
          $scope.$parent.saveSubGrid('Excel', masterRowId);
        };

        $scope.exportSubGridPDF = function (masterRowId) {
          $scope.$parent.saveSubGrid('PDF', masterRowId);
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerFavorite', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-favorite.html',
      scope: {
        model: '=',
        favoriteAction: '=',
        item: '='
      },
      controller: function ($scope) {
        $scope.customAction = function ($event) {
          $scope.favoriteAction.callback($scope.item);
          $event.stopPropagation();
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerRowActionMenu', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-row-action-menu.html',
      scope: {
        actions: '=',
        item: '=',
        mostRecentService: '=?',
        refreshGrid: '=?',
        gridDataSource: '=?',
        disabled: '=?ngDisabled',
        popupPosition: '<?'
      },
      controller: function ($scope) {
        $scope.shouldActionItemMenuBeEnabled = function (actions) {
          // Check to see if the action is visible and enabled
				    function actionIsAvailable (action) {
				        var enabled = true;
				        var visible = true;

            if (angular.isFunction(action.enabled)) {
              enabled = action.enabled($scope.item);
            }

            if (angular.isDefined(action.visible)) {
						    if (angular.isFunction(action.visible)) {
						        visible = action.visible($scope.item);
						    } else {
						        visible = action.visible;
						    }
            }

            return (enabled && visible);
          }

          if (angular.isArray(actions)) {
            // If at least one item is available, then we are good to go
            for (var i = 0; i < actions.length; i++) {
              if (actionIsAvailable(actions[i]) === true) {
                return true;
              }
            }
          }
          return false;
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerRowActions', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-row-actions.html',
      scope: {
        actions: '=',
        item: '=',
        mostRecentService: '=?',
        refreshGrid: '=?',
        gridDataSource: '=?'
      },
      controller: function ($scope) {
			    $scope.actionIsAvailable = function (action) {
			        if (angular.isFunction(action.enabled)) {
			            return action.enabled($scope.item);
			        }
			        return true;
			    };

			    $scope.actionIsEnabled = function (action) {
			        if (angular.isDefined(action.enable)) {
			            if (angular.isFunction(action.enable)) {
			                return action.enable($scope.item);
			            }

			            return action.enable;
			        }

			        return true;
			    };

			    $scope.actionIsVisible = function (action) {
			        if (angular.isDefined(action.visible)) {
			            if (angular.isFunction(action.visible)) {
			                return action.visible($scope.item);
			            }

			            return action.visible;
			        }

			        return true;
			    };

			    $scope.callAction = function (action) {
          if (action.enabled || action.enabled === undefined) {
            if (angular.isDefined(action.callback)) {
              action.callback($scope.item);
              if (angular.isDefined($scope.mostRecentService)) {
                $scope.mostRecentService.addRows([$scope.item]);
                if ($scope.refreshGrid) {
                  $scope.mostRecentService.fetchRows($scope.gridDataSource);
                }
              }
            } else {
              console.log('Action callback function is not defined');
            }
          }
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipManagerSavePresets',
    [
      'tipHelperFactory',
      'tipNotification',
      'tipGridCollection',
      'tipPresetsCollection',
      'tipuiConfig',
      '$interval',
      'tipMessageBus',
      function (
        tipHelperFactory,
        tipNotification,
        tipGridCollection,
        tipPresetsCollection,
        tipuiConfig,
        $interval,
        tipMessageBus
      ) {
        return {
          restrict: 'E',
          templateUrl: 'components/tipui/core/grid/templates/managers/tip-manager-save-presets.html',
          scope: {
            options: '=',
            widgetId: '='
          },
          controller: function ($scope, widgetService, $rootScope, tipLoader, tipGridCommon) {
            $scope.PRESET_NAME_MIN_LENGTH = tipuiConfig.gridDefaultsManagers.PRESET_NAME_MIN_LENGTH;
            $scope.CUSTOM_PRESET_COUNT = tipuiConfig.gridDefaultsManagers.CUSTOM_PRESET_COUNT;
            $scope.SYSTEM_PRESET_COUNT = tipuiConfig.gridDefaultsManagers.SYSTEM_PRESET_COUNT + 1;

            $scope.userPresets = [];
            $scope.systemPresets = [];
            $scope.selectedPreset = {};

            $scope.validateNewPresetName = function () {
              return angular.isUndefined($scope.presetName) || $scope.presetName.length < $scope.PRESET_NAME_MIN_LENGTH;
            };

            $scope.validatePresetName = function (nameToValidate) {
              var biggestNum = 0;
              var origName = nameToValidate;
              var nameExists = false;
              $scope.presets = [];
              angular.merge($scope.presets, $scope.systemPresets);
              angular.merge($scope.presets, $scope.userPresets);

              angular.forEach($scope.presets, function (preset) {
                /*
                                                         * Get part of the new name before last occurrence of '('
                                                         */
                var part = '';
                if (preset.name.indexOf('(') === -1 && preset.name.indexOf(')') === -1) {
                  part = preset.name;
                } else {
                  part = preset.name.substring(0, preset.name.toLowerCase().lastIndexOf('(') - 1);
                }
                if (part.toLowerCase() === nameToValidate.toLowerCase()) {
                  nameExists = true;
                  var regExp = /\(([^)]+)\)$/g;
                  var foundItRegEx = regExp.exec(preset.name);
                  if (foundItRegEx !== null && foundItRegEx[1]) {
                    if (parseInt(foundItRegEx[1]) > biggestNum) {
                      biggestNum = parseInt(foundItRegEx[1]);
                    }
                  }
                } else if (preset.name.toLowerCase() === nameToValidate.toLowerCase()) {
                  nameExists = true;
                }
              });
              var newName = (origName + ' (' + (biggestNum + 1) + ')');
              return nameExists ? newName : origName;
            };

            $scope.deletePreset = function (preset) {
              tipPresetsCollection.deleteUserPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
              $scope.customPresetsAmount = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId).length;
              $scope.userPresets = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId);
              widgetService.deletePresetData(preset.id).then(function () {
                tipNotification.showToasterMessage('Preset is deleted', 'success');
              }, function (error) {
                if (!error || error.length === 0) {
                  error = 'Error. Preset not deleted';
                }
                tipPresetsCollection.addUserPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                tipNotification.showToasterMessage(error, 'danger');
              });
            };

            $scope.changePreset = function (notify) {
              /* Converting $scope.selectedPreset.jsonData to JSON object if it is string type */
              if (typeof $scope.selectedPreset.jsonData === 'string' || $scope.selectedPreset.jsonData instanceof String) {
                $scope.selectedPreset.jsonData = JSON.parse($scope.selectedPreset.jsonData);
              }

              var currentGrid = tipGridCollection.get($scope.widgetId),
                isSystemPreset = $scope.selectedPreset.type && $scope.selectedPreset.type === 'system';

              if (angular.isDefined(currentGrid)) {
                var widgetOptions = {
                    columns: [],
                    dataSource: {
                      group: [],
                      sort: [],
                      filter: {
                        filters: []
                      }
                    }
                  },
                  systemDefaultPreset = tipPresetsCollection.getSystemDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId),

                  /* copy preset filter, group, sorting, columns before merging to avoid object formating problem */
                  /* for user presets take datasource values (applied by Kendo), for system presets take options values (configured by user) */
                  selectedPresetFilter = isSystemPreset ? $scope.selectedPreset.jsonData.filter : ($scope.selectedPreset.jsonData.dataSource.filter || null),
                  selectedPresetGroup = isSystemPreset ? $scope.selectedPreset.jsonData.group : ($scope.selectedPreset.jsonData.dataSource.group || null),
                  selectedPresetSort = isSystemPreset ? $scope.selectedPreset.jsonData.sort : ($scope.selectedPreset.jsonData.dataSource.sort || null),
                  selectedPresetColumns = $scope.selectedPreset.jsonData.columns;

                /* merge selected preset in system default preset, because configuration of system default preset can change and selected preset won't be up-to-date */
                /* in system preset we need to take System Default filter, group, sorting, columns, if other configuration is not defined */
                $scope.selectedPreset.jsonData = angular.merge(widgetOptions, systemDefaultPreset.jsonData, $scope.selectedPreset.jsonData);

                /* merge column from selected preset to default preset manually, because angular.merge doesn't work properly when columns change order */
                if (selectedPresetColumns) {
                  $scope.selectedPreset.jsonData.columns = getMergedColumns(angular.copy(systemDefaultPreset.jsonData.columns), selectedPresetColumns);
                }

                /* copy back filter, group, sorting to selected preset after merging with system default */
                if (angular.isDefined(selectedPresetFilter)) {
                  $scope.selectedPreset.jsonData.dataSource.filter = $scope.selectedPreset.jsonData.filter = angular.copy(selectedPresetFilter);
                }
                if (angular.isDefined(selectedPresetGroup)) {
                  $scope.selectedPreset.jsonData.dataSource.group = $scope.selectedPreset.jsonData.group = angular.copy(selectedPresetGroup);
                }
                if (angular.isDefined(selectedPresetSort)) {
                  $scope.selectedPreset.jsonData.dataSource.sort = $scope.selectedPreset.jsonData.sort = angular.copy(selectedPresetSort);
                }

                /* clear attributes to show columns (if configured 'hidden:false'), hidden by default preset */
                clearColumnHideAttributes($scope.selectedPreset.jsonData.columns);

                /* Update dataSource */
                $scope.selectedPreset.jsonData.dataSource.transport = currentGrid.dataSource.transport;
                $scope.selectedPreset.jsonData.dataSource.requestStart = function (data) {
                  if (data.sender._requestInProgress && currentGrid.wrapper) {
                    tipLoader.startComponentLoader(angular.element(currentGrid.wrapper[0]).find('.k-grid-content > table'));
                  }
                };

                /* Selecting system preset */
                if (isSystemPreset) {
                  var initialSelectedPreset = angular.copy($scope.selectedPreset.jsonData);

                  /*
                                                               * Copy all needed properties to grid options to avoid extra server requests.
                                                               * pageSize + filter + sort + group
                                                               */
                  if (initialSelectedPreset.pageSize) {
                    $scope.selectedPreset.jsonData.pageable.pageSize = initialSelectedPreset.pageSize;
                  }
                  /* system presets configuration need to be formatted into Kendo specified configuration */
                  $scope.selectedPreset.jsonData.filter = $scope.selectedPreset.jsonData.dataSource.filter = getFilterProp(initialSelectedPreset);
                  $scope.selectedPreset.jsonData.dataSource.sort = getSortProp(initialSelectedPreset);
                  $scope.selectedPreset.jsonData.dataSource.group = getGroupProp(initialSelectedPreset);

                  // TODO: remove after QA checking
                  /* for reordering column, reorder columns after setOptions */
                  /* Checking is there columns defined in selected preset if no - there is no need to do ordering and hiding of columns */
                  // reorderGridColumns($scope.selectedPreset.jsonData.columns);
                }
                /* update grid options */
                currentGrid.setOptions($scope.selectedPreset.jsonData);

                // force to update grid (Kendo bug)
                tipGridCommon.forceGridLockedContentRedraw(currentGrid);
              }

              // tipGridCollection.get($scope.widgetId).dataSource.read(); //removed extra request

              sendChangePresetEvents(currentGrid, notify);
            };

            function sendChangePresetEvents (grid, notify) {
              // Preset selected
              if (grid) {
                tipPresetsCollection.setSelectedPreset(tipuiConfig.currentModule.title, $scope.widgetId, $scope.selectedPreset);
              }

              $rootScope.$broadcast('tip-preset-changed', {});

              if ($scope.options.presetManager && typeof $scope.options.presetManager.change === 'function') {
                $scope.options.presetManager.change({
                  preset: $scope.selectedPreset
                });
              }

              tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'grid.presets.changed',
                data: {preset: $scope.selectedPreset}
              });

              if (notify) {
                tipNotification.showToasterMessage('Preset is loaded', 'success');
              }
            }

            function clearAttributes (attributes, str) {
              if (angular.isDefined(attributes) && angular.isDefined(attributes.style)) {
                attributes.style = attributes.style.replace(str, '');
              }
            }

            function clearColumnHideAttributes (columns) {
              angular.forEach(columns, function (column) {
                if (angular.isDefined(column.hidden) && column.hidden === false) {
                  clearAttributes(column.attributes, 'display:none');
                  clearAttributes(column.footerAttributes, 'display:none');
                  clearAttributes(column.headerAttributes, 'display:none');
                }
              });
            }

            function getMergedColumns (initialColumns, selectedPresetColumns) {
              var selectedColumn;

              /* take columns from initialColumns array and find proper one from selectedPresetColumns to copy missing properties */
              initialColumns.forEach(function (initColumn) {
                if (initColumn.tipCheckbox) {
                  selectedColumn = findColumnsByType(selectedPresetColumns, 'tipCheckbox')[0];
                } else if (initColumn.tipAction) {
                  selectedColumn = findColumnsByType(selectedPresetColumns, 'tipAction')[0];
                } else if (initColumn.tipFavorite) {
                  selectedColumn = findColumnsByType(selectedPresetColumns, 'tipFavorite')[0];
                } else if (initColumn.tipRadio) {
                  selectedColumn = findColumnsByType(selectedPresetColumns, 'tipRadio')[0];
                } else if (initColumn.field) {
                  var cols = findColumnsByType(selectedPresetColumns, null, initColumn.field);
                  if (cols.length > 1) {
                    selectedColumn = getColumnFromSameFieldsArray(initColumn, cols);
                    var prevSameColumnWithOrder = initialColumns.filter(function (el) {
                      return el.field === initColumn.field && selectedColumn.order === el.order;
                    });
                    if (prevSameColumnWithOrder.length > 0) {
                      if (selectedColumn.order) {
                        selectedColumn = cols.filter(function (el) {
                          return selectedColumn.order !== el.order;
                        })[0];
                      }
                    }
                  } else if (cols.length === 1) {
                    selectedColumn = cols[0];
                  }
                }
                if (selectedColumn) {
                  if (selectedColumn.columns) {
                    initColumn.columns = getMergedColumns(initColumn.columns, selectedColumn.columns);
                  }

                  mergeProperties(initColumn, selectedColumn);
                }
                selectedColumn = null;
              });

              /* sort initialColumns array using order property */
              initialColumns.sort(function (obj1, obj2) {
                // if (obj1.hasOwnProperty('order') && obj2.hasOwnProperty('order')) {
                return obj1.order - obj2.order;
                /* } else {
                                                            return -1;
                                                        } */
              });

              /* delete column.order property to prevent saving it later */
              initialColumns.forEach(function (col) {
                delete col.order;
              });
              return initialColumns;
            }

            function closureComparison (initColumn, col) {
              var isIdentical = null,
                compProps = ['field', 'headerTemplate', 'template'];
              for (var propCols in col) {
                for (var prop in initColumn) {
                  if (typeof initColumn[prop] === 'object' && typeof col[propCols] === 'object') {
                    if (prop === propCols) {
                      isIdentical = closureComparison(initColumn[prop], col[propCols]);
                    }
                  } else if (initColumn.hasOwnProperty(prop) && (prop === propCols) && compProps[prop] && (initColumn[prop] !== col[propCols])) {
                    isIdentical = false;
                    break;
                  }
                }
                if (isIdentical === false) {
                  break;
                }
              }
              return isIdentical;
            }

            function getColumnFromSameFieldsArray (initColumn, cols) {
              var resColumn = {},
                isIdentical = null;

              for (var i in cols) {
                isIdentical = closureComparison(initColumn, cols[i]);
                if (isIdentical === null) {
                  resColumn = cols[i];
                  break;
                }
              }
              return resColumn;
            }

            function findColumnsByType (columns, type, fieldName) {
              var arr = [];
              for (var i = 0; i < columns.length; i++) {
                var col = columns[i];
                if (!angular.isDefined(col.order)) {
                  col.order = i;
                }
                if ((type && col[type] === true) || (fieldName && col.field === fieldName)) {
                  arr.push(col);
                }
              }
              return arr;
            }

            function mergeProperties (toObj, fromObj) {
              for (var prop in fromObj) {
                if (fromObj.hasOwnProperty(prop) && prop !== 'columns') {
                  if (angular.isObject(fromObj[prop])) {
                    if (!angular.isObject(toObj[prop])) {
                      toObj[prop] = {};
                    }
                    mergeProperties(fromObj[prop], toObj[prop]);
                  }
                  if (!angular.isObject(fromObj[prop]) && prop !== 'id') {
                    toObj[prop] = fromObj[prop];
                  }
                }
              }
            }

            function getSortProp (preset) {
              if (angular.isDefined(preset.sort)) {
                return preset.sort;
              }

              return preset.dataSource.sort || null;
            }

            function getGroupProp (preset) {
              if (angular.isDefined(preset.group)) {
                return preset.group ? [preset.group] : [];
              }

              return preset.dataSource.group || [];
            }

            function getFilterProp (preset) {
              if (preset.dataSource.filter) {
                if (preset.dataSource.filter.filters && preset.dataSource.filter.filters.length > 0) {
                  return preset.dataSource.filter;
                } else {
                  return {filters: [preset.dataSource.filter]};
                }
              }

              return null;
            }

            $scope.getPresets = function () {
              /* Loading System presets */

              /* Waiting for widget to be created */
              var stop = $interval(function () {
                if (tipGridCollection.get($scope.widgetId)) {
                  $scope.systemPresets = tipPresetsCollection.getSystemPresets(tipuiConfig.currentModule.title, $scope.widgetId);
                  $interval.cancel(stop);
                }
              }, 50);

              /* Loading user presets */
              if (tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId) !== null) {
                loadUserPresets();
              } else {
                widgetService.getPresets($scope.widgetId).then(function (result) {
                  tipPresetsCollection.addUserPresets(tipuiConfig.currentModule.title, $scope.widgetId, result.data.presets);
                  loadUserPresets();
                }, function () {
                  tipNotification.showToasterMessage('Presets Service is unavailable', 'danger');
                });
              }
            };

            function loadUserPresets () {
              $scope.userPresets = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId);
              $scope.customPresetsAmount = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId).length;
              /* Setting default preset */
              var userDefaultPreset = tipPresetsCollection.getUserDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId);
              if (userDefaultPreset !== null) {
                $scope.selectedPreset = userDefaultPreset;
                $scope.changePreset();
              } else if (tipPresetsCollection.getSystemPresets(tipuiConfig.currentModule.title, $scope.widgetId).length > 0) {
                $scope.selectedPreset = tipPresetsCollection.getSystemDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId);
                sendChangePresetEvents(tipGridCollection.get($scope.widgetId));
              }
            }

            $scope.saveNewPreset = function () {
              if (tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId).length < 15) {
                if (angular.isUndefined($scope.presetName) || $scope.presetName.length < $scope.PRESET_NAME_MIN_LENGTH) {
                  tipNotification.showToasterMessage('Preset Name is too short', 'warning');
                  return;
                }

                var presetName = $scope.validatePresetName($scope.presetName);
                if (presetName.length > 250) {
                  tipNotification.showToasterMessage('Preset Name is too long (Maximum 250 characters)', 'warning');
                  return;
                }

                var saveObject = tipGridCollection.get($scope.widgetId).getOptions();

                /* Setting page size on grid options from data source */
                if (saveObject.pageable) {
                  saveObject.pageable.pageSize = saveObject.dataSource.pageSize;
                }

                /* Reseting page number to null before saving presets options to database */
                saveObject.dataSource.page = null;

                var presetId = tipHelperFactory.createGuid();
                var now = new Date();

                var preset = {
                  id: presetId,
                  isDefault: false,
                  name: presetName,
                  widgetId: $scope.widgetId,
                  jsonData: saveObject,
                  updatetedAt: now.toISOString()
                };
                tipPresetsCollection.addUserPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                $scope.userPresets = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId);
                $scope.customPresetsAmount = $scope.userPresets.length;
                widgetService.setPresetData(
                  presetId,
                  $scope.widgetId,
                  presetName,
                  JSON.stringify(saveObject))
                  .then(function () {
                    $scope.sending = false;
                    $scope.selectedPreset.Id = presetId;
                    $scope.presetName = '';
                    $scope.selectedPreset = preset;
                    $scope.changePreset();

                    tipNotification.showToasterMessage('Preset is created', 'success');
                  }, function (error) {
                    tipPresetsCollection.deleteUserPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                    if (angular.isDefined(error.errors) && angular.isDefined(error.errors.general)) {
                      tipNotification.showToasterMessage(error.errors.general, 'danger');
                    } else {
                      tipNotification.showToasterMessage('Save preset error', 'danger');
                    }
                  });
              } else {
                tipNotification.showToasterMessage('You have reached the maximum number of presets allowed. Please delete a preset to continue', 'warning');
              }
            };

            $scope.changeDefaultStatus = function (preset) {
              if (preset.isDefault) {
                tipPresetsCollection.unsetUserDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                widgetService.setToLocal(preset.id, false)
                  .then(function () {

                  }, function (error) {
                    if (!error || error.length === 0) {
                      error = 'Error. Preset operation not completed';
                    }
                    tipNotification.showToasterMessage(error, 'danger');
                    $scope.sending = false;
                  });
              } else {
                tipPresetsCollection.setUserDefaultPreset(tipuiConfig.currentModule.title, $scope.widgetId, preset);
                widgetService.setToLocal(preset.id, true)
                  .then(function () {

                  }, function (error) {
                    if (!error || error.length === 0) {
                      error = 'Error. Preset operation not completed';
                    }
                    tipNotification.showToasterMessage(error, 'danger');
                    $scope.sending = false;
                  });
              }
              $scope.userPresets = tipPresetsCollection.getUserPresets(tipuiConfig.currentModule.title, $scope.widgetId);
            };

            $scope.widgetError = null;

            if ($scope.widgetId) {
              $scope.getPresets();
            } else {
              $scope.widgetError = 'Presets manager is not configured on this grid, missing widget id';
            }
          }
        };
      }]);

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarAddRow', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-add-row.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function ($scope, $uibModal) {
        var template = '<div tip-draggable-modal>' +
                    '<div class="modal-header">' +
                    '<i class="glyphish-close icon-sm tip-modal-close-button" role="button" ng-click="vm.cancel()" tabindex="0"></i>' +
                    '<h2 class="modal-title">{{ vm.header }}</h2>' +
                    '</div>' +
                    '<div class="modal-body">' +
                    '<div add-row-body></div>' +
                    '</div>' +
                    '<div class="modal-footer">' +
                    '<button type="submit" class="btn btn-default" ng-click="vm.save()">{{ vm.saveButton }}</button>' +
                    '<button type="button" class="btn btn-default" ng-click="vm.cancel()">{{ vm.cancelButton }}</button>' +
                    '</div>' +
                    '</div>';
        $scope.addRow = function () {
          // modalInstance
          $uibModal.open({
            animation: true,
            template: template,
            backdrop: false,
            controller: 'AddRowModalCtrl',
            controllerAs: 'vm',
            resolve: {
              widgetId: function () {
                return $scope.widgetId;
              }
            }
          });
        };
      }
    };
  })
  .controller('AddRowModalCtrl', function ($uibModalInstance, widgetId, tipGridCollection, tipNotification) {
    var vm = this;
    vm.save = save;
    vm.cancel = cancel;
    vm.header = 'Add row';
    vm.saveButton = 'Save';
    vm.cancelButton = 'Cancel';
    vm.grid = tipGridCollection.get(widgetId);
    vm.row = {};
    vm.errors = [];

    return vm;

    function save () {
      if (runValidation() && vm.errors.length === 0) {
        vm.grid.dataSource.insert(vm.row);
        vm.grid.saveChanges();
        $uibModalInstance.close();
      }
    }

    function runValidation () {
      var requiredElements = $('#rowForm').find('.required').siblings();
      var isValid = true;
      angular.forEach(requiredElements, function (element) {
        if (element.value == '' && isValid) {
          isValid = false;
          element.parentNode.classList.add('has-error');
          tipNotification.showToasterMessage('Check required fields', 'warning');
        }
      });
      return isValid;
    }

    function cancel () {
      $uibModalInstance.dismiss('cancel');
    }
  }).directive('addRowBody', function ($compile) {
    return {
      link: function (scope, element) {
        var model = scope.vm.grid.dataSource.options.schema.model;
        var fields = model.fields;
        var template = '<form id = "rowForm">';
        angular.forEach(scope.vm.grid.columns, function (column) {
          if (angular.isDefined(column.field) && column.field !== model.id) {
            var requiredClass = '';
            var required = '';
            if (fields[column.field].validation && fields[column.field].validation.required) {
              requiredClass = 'class="required"';
              required = 'required';
            }
            if (fields[column.field].type === 'boolean') {
              scope.vm.row[column.field] = false;
              template += '<div class="form-group checkbox"><label><input type="checkbox" ng-model="vm.row.' + column.field + '" add-row-validation><span></span>' + column.title + '</label></div>';
            } else if (fields[column.field].type === 'number') {
              var defaultValue = fields[column.field].defaultValue || 0;
              scope.vm.row[column.field] = defaultValue;
              var minMax = getMinMax(fields[column.field]);
              template += '<div class="form-group"><label ' + requiredClass + ' for="' + column.field + '">' + column.title + '</label><input name="' + column.field + '" type="number" class="form-control" ng-model="vm.row.' + column.field + '" ' + minMax + ' add-row-validation ' + required + '></div>';
            } else {
              template += '<div class="form-group"><label ' + requiredClass + ' for="' + column.field + '">' + column.title + '</label><input name="' + column.field + '" type="text" class="form-control" ng-model="vm.row.' + column.field + '" add-row-validation ' + required + '></div>';
            }
          }
        });
        template += '</form>';

        element.append($compile(template)(scope));

        function getMinMax (config) {
          var min = angular.isDefined(config.validation.min) ? config.validation.min : '';
          var max = angular.isDefined(config.validation.max) ? config.validation.max : '';
          if (min >= 0 && max >= 0) {
            return 'min=' + min + ' max=' + max;
          }
          // never accures
          // else if (min == '' && max >= 0) {
          //   return 'max=' + max;
          // } else if (min >= 0 && max == '') {
          //   return 'min=' + min;
          // }
          return '';
        }
      }
    };
  }).directive('addRowValidation', function () {
    return {
      restrict: 'A',
      link: function (scope, element, attrs) {
        element.on('blur', function () {
          validateField();
        });

        function validateField () {
          var key = attrs.name;
          var model = scope.vm.grid.dataSource.options.schema.model.fields;

          if (model[key].validation && model[key].validation.required) {
            var isValid;
            if ($.isFunction(model[key].validation.validation)) {
              isValid = model[key].validation.validation(element);
            }
            if (element.val() == '' || !isValid) {
              var message = element.attr('data-validation-msg') || 'This field is required.';
              if (element.parent().find('.validation-msg').length === 0) {
                element.parent().append('<span class ="validation-msg">' + message + '</span>');
                scope.vm.errors.push(message);
              } else {
                element.parent().find('.validation-msg').text(message);
              }
              element.parent().addClass('has-error');
            } else {
              element.parent().find('.validation-msg').remove();
              element.parent().removeClass('has-error');
              scope.vm.errors.shift();
            }
          }
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarColumn', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-column.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function () {
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarCustomAction', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-action.html',
      scope: {
        action: '=',
        isActive: '=',
        isEnabled: '='
      },
      controller: function ($scope) {
        $scope.clickCustomAction = function () {
          if ($scope.isEnabled) {
            if ($scope.action.callback) {
              $scope.action.callback();
            }
            if ($scope.action.isToggleable) {
              $scope.isActive = !$scope.isActive;
            }
          }
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarCustomActions', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-actions.html',
      scope: false,
      controller: function ($scope) {
        if ($scope.options.toolbarButtons.customActions) {
          $scope.actives = $scope.options.toolbarButtons.customActions.map(function () {
            return false;
          });

          $scope.options.customActionTogglers = $scope.options.toolbarButtons.customActions.map(function (action, i) {
            return function (isChecked) {
              if (action.isToggleable) {
                if (angular.isDefined(isChecked)) {
                  $scope.actives[i] = isChecked;
                } else {
                  $scope.actives[i] = !$scope.actives[i];
                }
              }
            };
          });
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarCustomButtons', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-buttons.html',
      scope: false,
      controller: function () {
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarEditMode', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-edit-mode.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function ($scope, $interval, tipGridCollection) {
        $scope.options.toggleEditableButton = function () {
          if ($scope.editableMode) {
            tipGridCollection.get($scope.widgetId).cancelChanges();
          }
          callFunctionAfterCallback($scope.options.tipEditingStartCallback, null, $scope.toggleEditableMode);
        };
        /*
				 * Use $scope.editableMode flag to identify editable state of grid.
				 * $scope.options.editable  is not always up-to-date
				 */
        $scope.options.isEditableMode = function () {
          return $scope.editableMode;
        };

        $scope.toggleEditableMode = function () {
          var grid = tipGridCollection.get($scope.widgetId);
          var selectedGridOptions = grid.getOptions();
          selectedGridOptions.editable = !selectedGridOptions.editable;
          selectedGridOptions.dataSource = null; // remove dataSource to avoid extra server call
          grid.setOptions(selectedGridOptions);

          $scope.editableMode = !$scope.editableMode;

          if (selectedGridOptions.editable) {
            $scope.uncheckAll();
            angular.element(grid.wrapper).closest('.grid').siblings('.grid-actions').find('a.btn').addClass('disabled');

            var stop = $interval(function () {
              if (angular.element(grid.wrapper).find('tr').length > 1) {
                $scope.options.columns.every(function (column, index) {
                  if ((angular.isDefined(column.hidden) && column.hidden) ||
												column.tipTaggable || column.tipAction || column.tipCheckbox || column.tipFavorite || column.tipRadio ||
												(angular.isDefined(column.field) && angular.isDefined($scope.gridDataSource.options.schema.model.fields) &&
												angular.isDefined($scope.gridDataSource.options.schema.model.fields[column.field]) &&
												angular.isDefined($scope.gridDataSource.options.schema.model.fields[column.field].editable) && !$scope.gridDataSource.options.schema.model.fields[column.field].editable)) {
                    return true;
                  } else {
                    if (angular.element(grid.wrapper).find('.k-hierarchy-cell, .k-hierarchy-col').length > 0) {
                      index++;
                    }
                    /** this string has been committed, it causes a bug with blinking a first selected element **/
                    // angular.element(tipGridCollection.get($scope.widgetId).wrapper).find('tr:eq(1) td:eq(' + index + ')').click();
                    return false;
                  }
                });
                $interval.cancel(stop);
              }
            }, 50);
          } else {
            angular.element(grid.wrapper).closest('.grid').siblings('.grid-actions').find('a.btn').removeClass('disabled');
          }
        };

        $scope.options.cancelBatchEditing = function () {
          tipGridCollection.get($scope.widgetId).cancelChanges();
          $scope.toggleEditableMode();
        };

        $scope.options.saveBatchEditing = function () {
          if ($scope.grid.editable ? $scope.grid.editable.validatable.validate() : true) {
            callFunctionAfterCallback($scope.options.tipEditingValidationCallback,
              [$scope.gridDataSource.data(), angular.element(tipGridCollection.get($scope.widgetId).wrapper)],
              saveGridCollectionChanges);
          }
        };

        function callFunctionAfterCallback (callback, callbackArguments, func) {
          if (angular.isDefined(callback) && angular.isFunction(callback)) {
            var result = callback.apply(this, callbackArguments);
            if (angular.isFunction(result.then)) { // is promise
              result.then(function () {
                func();
              });
            } else {
              if (result) {
                func();
              }
            }
            return;
          }
          func();
        }

        function saveGridCollectionChanges () {
          tipGridCollection.get($scope.widgetId).saveChanges();
          $scope.toggleEditableMode();
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
    .directive('tipToolbarExport', ['tipuiConfig', function (tipuiConfig) {
        return {
            restrict: 'E',
            templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-export.html',
            transclude: false,
            scope: false,
            replace: false,
            controller: function ($scope, $timeout, $compile, tipGridCollection, tipMessageBus, tipLoader) {
                /*
                         variable for limiting export
                         */
                $scope.recordSize = tipuiConfig.gridDefaultsExport.RECORD_SIZE;
                $scope.isAllPagesExported = tipuiConfig.gridDefaultsExport.IS_ALL_PAGES_EXPORTED;

                $scope.PDF_RECORD_LIMIT = tipuiConfig.gridDefaultsExport.PDF_RECORD_LIMIT;
                $scope.EXCEL_RECORD_LIMIT = tipuiConfig.gridDefaultsExport.EXCEL_RECORD_LIMIT;
                $scope.exportAllowed = tipuiConfig.gridDefaultsExport.ALLOWED;

                /* flag used for hide action columns while data and grid processed for export */
                $scope.exportFlag = false;

                $scope.toggleColumns = function (e, show) {
                    e.sender.columns.forEach(function (column) {
                        if (angular.isDefined(column.tipNoExport) && column.tipNoExport) {
                            if (show) {
                                e.sender.showColumn(column);
                            } else {
                                e.sender.hideColumn(column);
                            }
                        }
                    });
                };
                /*
                       function hides columns marked with tag tipNoExport
                       */
                $scope.manageColumns = function (e, exportFormat) {
                    var fitColumns = function (parentColumn) { // Recursive function to auto fit all column with multi headers, before export
                        var grid = e.sender;
                        var columns = e.sender.columns;
                        if (parentColumn && parentColumn.columns) {
                            columns = parentColumn.columns;
                        }
                        columns.forEach(function (col) {
                            if (col.columns) {
                                if (!col.locked) {
                                    return fitColumns(col);
                                }
                            } else {
                                if (col.locked === true) {
                                    col.locked = false;
                                    grid.autoFitColumn(col);
                                } else {
                                    grid.autoFitColumn(col);
                                }
                            }
                        });
                    };
                    if (!$scope.exportFlag) {
                        $scope.exportFlag = true;
                        if (exportFormat === 'pdf') {
                            $scope.disableExportButtons(true);
                            $scope.showLoadingSpinner(true);
                            $scope.toggleColumns(e, false);
                            var colArrayBeforeExport = angular.copy(e.sender.columns); // Original columns before export, which ones we show again after pdf export
                            var colArray;

                            if ($scope.options.exportToPdf.multiPagesExport) {
                                e.preventDefault();
                                fitColumns();
                                e.sender.saveAsPDF().done(function () {
                                    $scope.$apply(function () {
                                        e.sender.columns = colArrayBeforeExport; // original columns before export
                                        e.sender.refresh();
                                        $scope.disableExportButtons(false);
                                        $scope.exportFlag = false;
                                        $scope.toggleColumns(e, true);
                                        $timeout(function () {
                                            $scope.showLoadingSpinner(false);
                                        }, 1000);
                                    });
                                });
                            } else {
                                e.preventDefault();
                                var pdfExportFunc = function (exportDataSource) {
                                    var container = angular.element('<div>', {id: 'tmp', class: 'grid'});
                                    angular.element(document).find('.wrapper')
                                        .append(container);
                                    var gridContainer = angular.element('<div>', {class: 'grid-content no-header'});
                                    container.append(gridContainer);

                                    var grid = angular.element('<div>', {class: 'kendo-grid grid'});

                                    grid.attr('k-options', 'exportOptions');
                                    gridContainer.append(grid);

                                    colArray = colArray.filter(function (value) {
                                        return !value.tipNoExport && !value.hidden;
                                    });

                                    grid.css('font-family', '"Helvetica Neue", Helvetica, Arial, sans-serif');

                                    $scope.exportOptions = {
                                        dataSource: new kendo.data.DataSource(exportDataSource),
                                        pdf: {
                                            paperSize: 'auto',
                                            margin: '1cm',
                                            allPages: false,
                                            multiPage: true,
                                            fileName: angular.isDefined(e.sender.options.pdf.fileName) ? e.sender.options.pdf.fileName : ''
                                        },
                                        columns: colArray,
                                        groupable: true,
                                        pageable: false,
                                        sortable: true,
                                        dataBound: function () {
                                            $timeout(function () {
                                                container.width(e.sender.table.width() + 300);
                                                grid.data('kendoGrid').saveAsPDF().done(function () {
                                                    container.remove();
                                                    $scope.$apply(function () {
                                                        e.sender.dataSource.pageSize(prevPageSize); // go back to page size before export
                                                        e.sender.columns = colArrayBeforeExport; // original columns before export
                                                        e.sender.refresh();
                                                        $scope.disableExportButtons(false);
                                                        $scope.exportFlag = false;
                                                        $scope.toggleColumns(e, true);
                                                        $timeout(function () {
                                                            $scope.showLoadingSpinner(false);
                                                        }, exportLength === prevPageSize ? 0 : 1000);
                                                    });
                                                });
                                            });
                                        }
                                    };
                                    $compile(grid)($scope);
                                };

                                var prevPageSize = e.sender.dataSource._pageSize;
                                var exportLength = prevPageSize;
                                var exportDataSourceObj = _.assign({
                                    filter: e.sender.dataSource.filter(),
                                    sort: e.sender.dataSource.sort()
                                }, e.sender.dataSource.options);

                                if ($scope.options.exportToPdf) {
                                    exportLength = (!$scope.options.exportToPdf.exportAllRows) ? prevPageSize : (e.sender.dataSource._total < $scope.PDF_RECORD_LIMIT) ? e.sender.dataSource._total : $scope.PDF_RECORD_LIMIT;
                                }

                                if (!!e.sender.dataSource.transport.options && e.sender.dataSource.transport.options.read && e.sender.dataSource.transport.options.read.url) {
                                    exportDataSourceObj.transport = e.sender.dataSource.transport.options;
                                } else {
                                    delete exportDataSourceObj.transport;
                                    exportDataSourceObj.data = e.sender.dataSource.data();
                                }
                                exportDataSourceObj.pageSize = exportLength;

                                if (prevPageSize === exportLength) {
                                    fitColumns();
                                    colArray = angular.copy(e.sender.columns);
                                    pdfExportFunc(exportDataSourceObj);
                                } else {
                                    e.sender.dataSource.pageSize(exportLength); // In order to adjust columns by all rows in export, not only by first visible page, we change grid page size to export length.
                                    e.sender.dataSource.read().then(function () { // Because off serverPagination, to adjust columns by all exportable rows, we load data equal to export length.
                                        fitColumns();
                                        colArray = angular.copy(e.sender.columns);
                                        pdfExportFunc(exportDataSourceObj);
                                    });
                                }
                            }
                        } else if (exportFormat === 'excel') {
                            if (e.sender.dataSource._total > $scope.EXCEL_RECORD_LIMIT) {
                                // record original options
                                $scope.recordSize = angular.copy(e.sender.dataSource._take);
                                $scope.isAllPagesExported = angular.copy(e.sender.options.excel.allPages);
                                // put export limits
                                e.sender.dataSource._take = $scope.EXCEL_RECORD_LIMIT;
                                e.sender.options.excel.allPages = false;
                            }

                            $timeout(function () {
                                $scope.disableExportButtons(false);
                                $scope.showLoadingSpinner(false);
                                $scope.exportFlag = false;
                            });
                        }
                    }
                };

                $scope.disableExportButtons = function (val) {
                    $scope.exportAllowed = !val;
                };

                $scope.showLoadingSpinner = function (val) {
                    val ? tipLoader.start(null, null, 'Exporting...') : tipLoader.stop();
                };

                // unsubcribeMessageBus
                tipMessageBus.subscribe({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'tipGridCollection.kendoWidgetCreated.' + $scope.widgetId,
                    scope: $scope,
                    callback: function (envelope, data) {
                        /* Prevent multiple exports on one click. Export initiates tipGridCollection.kendoWidgetCreated which creates improper binding */
                        tipGridCollection.get(data.widgetId)._events.pdfExport = [];
                        tipGridCollection.get(data.widgetId)._events.excelExport = [];

                        tipGridCollection.get(data.widgetId).bind('pdfExport', pdfExportSubscribe);
                        tipGridCollection.get(data.widgetId).bind('excelExport', excelExportSubscribe);
                    }
                });

                $scope.$on('$destroy', function () {
                    tipGridCollection.get($scope.widgetId).unbind('pdfExport', pdfExportSubscribe);
                    tipGridCollection.get($scope.widgetId).unbind('excelExport', excelExportSubscribe);
                });

                function pdfExportSubscribe(e) {
                    if ($scope.options.legacyExport) {
                        if (!$scope.exportFlag) {
                            e.preventDefault();
                            $scope.disableExportButtons(true);
                            $scope.showLoadingSpinner(true);
                            $scope.exportFlag = true;
                            $scope.toggleColumns(e, false);
                            e.sender.saveAsPDF().done(function () {
                                $scope.toggleColumns(e, true);
                                $timeout(function () {
                                    $scope.disableExportButtons(false);
                                    $scope.showLoadingSpinner(false);
                                    $scope.exportFlag = false;
                                });
                            });
                        }
                    } else {
                        $scope.manageColumns(e, 'pdf');
                    }
                }

                function excelExportSubscribe(e) {
                    if (e.isDefaultPrevented()) {
                        $scope.manageColumns(e, 'excel');
                        $scope.disableExportButtons(false);
                        e.sender.dataSource._take = $scope.recordSize;
                        e.sender.options.excel.allPages = $scope.isAllPagesExported;
                        $scope.exportFlag = false;

                        return;
                    }

                    var rows = angular.copy(e.workbook.sheets[0].rows);
                    var columns = e.sender.columns;

                    var visibleColumns = columns.filter(function (item) {
                        return !item.hidden && !item.tipNoExport;
                    });

                    var visibleRows = _.forEach(rows, function (x) {
                        x.cells = x.cells.filter(function (y) {
                            // return angular.isDefined(y.value);
                            return 'value' in y;
                        });
                    });

                    for (var col = 0; col < visibleColumns.length; col++) {
                        for (var row = 0; row < visibleRows.length; row++) {
                            var offset = e.workbook.sheets[0].rows[row].cells.length - visibleRows[row].cells.length;

                            if (angular.isDefined(visibleRows[row].cells[col]) && angular.isDefined(visibleRows[row].cells[col].value)) {
                                if ((visibleRows[row].type === 'data' || visibleRows[row].type === 'group-footer' || visibleRows[row].type === 'footer') && (visibleColumns[col] && visibleColumns[col].excelFormat && !visibleColumns[col].hidden)) {
                                    visibleRows[row].cells[col].format = typeof visibleColumns[col].excelFormat === "function" ? visibleColumns[col].excelFormat(e, row, col) : visibleColumns[col].excelFormat;
                                }
                                if (visibleRows[row].type === 'data') {
                                    _.forEach(visibleColumns[col].excelFilters, function (filter) {
                                        visibleRows[row].cells[col].value = filter(visibleRows[row].cells[col].value, e.data[row - 1]);
                                    });

                                    e.workbook.sheets[0].rows[row].cells[col + offset] = visibleRows[row].cells[col];
                                }
                            }
                        }
                    }

                    for (var index = 0; index < visibleRows.length; index++) {
                        var item = visibleRows[index];
                        if (item.type === 'footer' || item.type === 'group-footer') {
                            applyExcelFiltersToFooter(e.workbook, visibleColumns, index, e.data);
                        }
                    }

                    $scope.manageColumns(e, 'excel');
                    $scope.disableExportButtons(false);
                    e.sender.dataSource._take = $scope.recordSize;
                    e.sender.options.excel.allPages = $scope.isAllPagesExported;
                    $scope.exportFlag = false;
                }

                function applyExcelFiltersToFooter(workbook, visibleColumns, row, data) {
                    var offset = workbook.sheets[0].rows[row].cells.length - visibleColumns.length;

                    for (var col = offset; col < workbook.sheets[0].rows[row].cells.length; col++) {
                        if (angular.isDefined(workbook.sheets[0].rows[row].cells[col].value)) {
                            var tmp;

                            try {
                                tmp = angular.element(workbook.sheets[0].rows[row].cells[col].value).text();
                                var number = Number(tmp);
                                workbook.sheets[0].rows[row].cells[col].value = Number.isNaN(number) ? tmp : number;
                            } catch (err) {
                                tmp = workbook.sheets[0].rows[row].cells[col].value;
                            }

                            if (angular.isDefined(visibleColumns[col - offset].excelFilters) && typeof visibleColumns[col - offset].excelFilters === 'object') {
                                var intermediateValue = tmp;
                                var filteredValue;
                                _.forEach(visibleColumns[col - offset].excelFilters, function (filter) {
                                    intermediateValue = intermediateValue.match(/\-?\d+/g);
                                    filteredValue = filter(intermediateValue, data);
                                });

                                workbook.sheets[0].rows[row].cells[col].value = workbook.sheets[0].rows[row].cells[col].value.replace(intermediateValue, filteredValue);
                            }

                            if (angular.isDefined(visibleColumns[col - offset].excelFormat)) {
                                workbook.sheets[0].rows[row].cells[col].format = typeof visibleColumns[col - offset].excelFormat === "function" ? visibleColumns[col - offset].excelFormat({workbook: workbook}, row, col - offset) : visibleColumns[col - offset].excelFormat;
                            }
                            workbook.sheets[0].rows[row].cells[col].bold = true;
                        }
                    }
                }
            }
        };
    }]);

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarFavorite', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-favorite.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function ($scope, commonConfig) {
        /*
				 filter by favorite field from action panel
				 */
        $scope.filteredFavorite = $scope.filteredFavorite || false;
        $scope.filterFavorite = function () {
          $scope.filteredFavorite = !$scope.filteredFavorite;
          // TODO add/check server-side filtration
          $scope.gridDataSource.filter(commonConfig.addFilter($scope.gridDataSource, {
            field: 'favorite',
            operator: 'eq',
            value: true
          }, $scope.filteredFavorite));
        };
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarFullSearch',
    [
      'tipGridCollection',
      'tipMessageBus',
      '$timeout',
      function (
        tipGridCollection,
        tipMessageBus,
        $timeout
      ) {
        return {
          restrict: 'E',
          templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-full-search.html',
          scope: {
            /* options parameter is passed from parent grid */
            options: '=',
            /* Parent grid widgetId passed from parent grid */
            widgetId: '='
          },
          controller: function ($scope) {
            var filters = [];
            var currentFilter = undefined;
            var filtersCount = 0;
            $scope.search = {};
            $scope.searchOptions = {
              debounce: $scope.options.fullSearchDebounce
            };
            $scope.isSearchEnabled = isSearchEnabled;
            $scope.search = search;
            $scope.options.clearGridSearchBox = clearGridSearchBox;

            var fsOptions  = $scope.options.tipToolbarFullSearch;
            if (angular.isDefined(fsOptions)) {
              $scope.search.value = fsOptions.initialSearchText || '';
              fsOptions.filter = search;
              fsOptions.getSearchText = function () { return $scope.search.value; };
            }

            tipMessageBus.subscribe({
              module: 'tipui',
              channel: 'tipui',
              topic: 'tipGridCollection.kendoWidgetCreated.' + $scope.widgetId,
              callback: function (envelope, data) {
                if (angular.isUndefined(currentFilter)) { currentFilter = tipGridCollection.get($scope.widgetId).dataSource.filter(); }
                if (angular.isDefined(fsOptions)) {
                  fsOptions.initDefer.resolve();
                }
              }
            });

            /* Clear global search on preset change */
            tipMessageBus.subscribe({
              module: 'tipui',
              channel: 'tipui',
              topic: 'grid.presets.changed',
              callback: function (envelope, data) {
                $scope.options.clearGridSearchBox();
              }
            });

            /* Using same buildFilter function to check is our search should be enabled */
            function isSearchEnabled () {
              // Reseting filters
              filters = [];
              buildFilter($scope.options.columns, '');
              return filters.length > 0;
            }

            /* Search on change function */
            function search () {
              var searchFilter,
                resultFilter;

              // Reseting filters
              filters = [];
              filtersCount = 0;

              currentFilter = tipGridCollection.get($scope.widgetId).dataSource.filter();

              if ($scope.search.value !== '') {
                buildFilter($scope.options.columns, $scope.search.value);
                searchFilter = getSearchFilter(filters);
              }

              if (angular.isDefined(currentFilter) && currentFilter !== null) {
                /* check if currentFilter was generated before as resultFilter */
                if (currentFilter.isResult) {
                  /* remove previous fullSearch filters */
                  currentFilter.filters = currentFilter.filters.filter(function (item) {
                    return !item.isFullSearch;
                  });

                  resultFilter = currentFilter;
                } else {
                  resultFilter = getResultFilter([currentFilter]);
                }

                if (searchFilter) {
                  resultFilter.filters.push(searchFilter);
                }
              } else {
                resultFilter = getResultFilter([searchFilter]);
                resultFilter.filters = resultFilter.filters.filter(function (item) { return item; });
              }
              tipGridCollection.get($scope.widgetId).dataSource.filter(resultFilter);
            }

            function clearGridSearchBox (clearFilter) {
              $scope.search.value = '';
              if (clearFilter) {
                $scope.search();
              }
            }

            /* Building filters array recursively from parents grid columns object */
            function buildFilter (columns, searchValue) {
              for (var index in columns) {
                if (columns[index].columns) {
                  buildFilter(columns[index].columns, searchValue);
                }
                if (
                  angular.isDefined(columns[index].field) &&
                                    angular.isDefined(columns[index].fullSearch) &&
                                    columns[index].fullSearch !== false
                ) {
                  var operator = angular.isDefined(columns[index].fullSearch.operator) ? columns[index].fullSearch.operator : 'contains';
                  filters.push({ field: columns[index].field, operator: operator, value: searchValue });
                  searchValue && filtersCount++;
                }
                if (columns.length === index + 1) {
                  return;
                }
              }
            }

            function getResultFilter (filters) {
              return {
                logic: $scope.options.columnAndFullSearchLogic || 'and',
                filters: filters,
                isResult: true
              };
            }

            function getSearchFilter (filters) {
              return {
                logic: $scope.options.fullSearchLogic || 'or',
                filters: filters,
                isFullSearch: true
              };
            }

            /*
            * Workaround for double sorting bug 139083
            * Filter menu clear button doesn't trigger filter event on kendo grid in current 2016.2.504 kendo ui version
            * https://github.com/telerik/kendo-ui-core/issues/2512
            * */
            var grid = {};
            var doubleSortingCheck = function () {
              if (grid.dataSource.filter()) {
                var filters = grid.dataSource.filter().filters;
                if (filters.length === 1 && filters[0].isFullSearch && filters[0].filters.length !== filtersCount) { // call search() when we have fullSearch and clear button pressed in any column filter
                  search();
                }
              }
            };

            $timeout(function () {
              grid = tipGridCollection.get($scope.widgetId);
              grid.dataSource.bind('requestEnd', doubleSortingCheck);
            }, 0);

            $scope.$on('$destroy', function () {
              grid.dataSource.unbind('requestEnd', doubleSortingCheck);
            });
          }
        };
      }]);

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarMostRecent', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-most-recent.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function ($scope) {
        if (angular.isDefined($scope.mostRecentService)) {
          $scope.toggleMostRecent = function () {
            if (!$scope.showMostRecent) {
              $scope.showMostRecent = true;
              $scope.mostRecentService.fetchRows($scope.gridDataSource);
            } else {
              $scope.showMostRecent = false;
              $scope.mostRecentService.restoreRows($scope.gridDataSource);
            }
          };
        }
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarPresets', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-presets.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function () {
      }
    };
  });

'use strict';

angular.module('tipui.core.grid')
  .directive('tipToolbarRefresh', function () {
    return {
      restrict: 'E',
      templateUrl: 'components/tipui/core/grid/templates/toolbar/tip-toolbar-refresh.html',
      transclude: false,
      scope: false,
      replace: false,
      controller: function ($scope, tipGridCollection, tipNotification) {
        $scope.refresh = function () {
          var grid = tipGridCollection.get($scope.widgetId);
          if (angular.isUndefined(grid)) {
            tipNotification.showToasterMessage('Can\'t find object with such widgetId', 'danger');
            return;
          }
          if (angular.isFunction(grid.dataSource.read)) {
            angular.element($scope.grid.wrapper[0]).find('.k-grid-content-locked').css({ height: 'auto' });
            grid.dataSource.read();
          } else {
            tipNotification.showToasterMessage('Can\'t refresh data from local DataSource', 'warning');
          }
        };
      }
    };
  });

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/quick-links/tip-quick-links.html',
    '<div class="col-xs-12 col-sm-12 col-md-12 col-lg-12">\n' +
    '    <div class="row" ng-repeat="group in groupedLinks">\n' +
    '        <h2 class="col-xs-12">{{ group.name | uppercase }}</h2>\n' +
    '        <div class="col-xs-12 col-sm-6 col-md-2 col-lg-2" ng-repeat="link in group.quickLinks">\n' +
    '            <a class="btn tile-wrapper" role="button" tabindex="0" href="#" ng-model="openurl" ng-click="openLink(link)">\n' +
    '                <div>\n' +
    '                    <span ng-class="link.iconClass" class="icon-xlg"></span>\n' +
    '                    <div class="tile-heading">\n' +
    '                        <h5 data-ng-bind="link.title" data-ellipsis data-ellipsis-symbol="..."></h5>\n' +
    '                    </div>\n' +
    '                </div>\n' +
    '            </a>\n' +
    '        </div>\n' +
    '    </div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-checkbox.html',
    '<input ng-class="checkboxClass"\n' +
    '       type="checkbox"\n' +
    '       name="{{name}}"\n' +
    '       ng-model="model"\n' +
    '       ng-true-value="{{trueValue}}"\n' +
    '       ng-false-value="{{falseValue}}"/>\n' +
    '<label for="{{name}}" ng-click="checkboxClick()"><span ng-attr-class="{{labelClass}}" ng-class="{\'disabled\': disabled}"></span>{{title}}</label>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-confirmation.html',
    '<div class="modal-header">\n' +
    '	<h1 class="modal-title">{{title}}</h1>\n' +
    '	<i class="glyphish-close icon-sm tip-modal-close-button" role="button" ng-click="dialogInstance.close()"></i>\n' +
    '</div>\n' +
    '<div class="modal-body" ng-class="modalBodyClass">\n' +
    '	<div ng-repeat="message in messages track by $index" ng-bind-html="message"></div>\n' +
    '</div>\n' +
    '<div class="modal-footer" ng-class="modalFooterClass">\n' +
    '	<button ng-repeat="action in actions" class="btn" ng-class="action.class" ng-disabled="action.disabled"\n' +
    '	        ng-click="action.action(dialogInstance, actions, messages)">{{action.label}}\n' +
    '	</button>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-error-modal.html',
    '<div class="modal-header">\n' +
    '	<h1 class="modal-title">{{errorsObj.module}}: {{errorsObj.header}}</h1>\n' +
    '	<i class="glyphish-close icon-sm tip-modal-close-button" role="button" ng-click="close()"></i>\n' +
    '</div>\n' +
    '<div class="modal-body" ng-class="modalBodyClass">\n' +
    '	<div class="error-text">\n' +
    '		<div ng-if="isMulti()">\n' +
    '			<div class="count">{{errorsObj.errors.length}} errors were found:</div>\n' +
    '			<div class="errors-container">\n' +
    '				<div ng-repeat="error in errorsObj.errors">{{error}}</div>\n' +
    '			</div>\n' +
    '		</div>\n' +
    '		<div ng-if="!isMulti()">{{ errorsObj.errors[0] }}</div>\n' +
    '	</div>\n' +
    '</div>\n' +
    '<div class="modal-footer" ng-class="modalFooterClass">\n' +
    '	<button class="btn btn-secondary" type="button" ng-click="close()">Close</button>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-label-value.html',
    '<div class="row tip-label-value">\n' +
    '	<div class="alert alert-danger" ng-if="error">\n' +
    '		{{error}}\n' +
    '	</div>\n' +
    '	<div class="col-xs-12 col-sm-6" ng-if="!error">\n' +
    '		<label class="control-label">{{label}}</label>\n' +
    '	</div>\n' +
    '	<div class="col-xs-12 col-sm-6 value" ng-if="!error">\n' +
    '		<span>{{value}}</span>\n' +
    '	</div>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-radio-group.html',
    '<label ng-if="labelFirst" ng-class="labelClass" ng-repeat="item in repeatItems">\n' +
    '	{{item.label}}\n' +
    '	<input type="radio" ng-model="$parent.$parent.model" name="{{name}}" ng-value="item.value"\n' +
    '	       ng-class="radioboxClass" ng-click="radioboxClick(item)" ng-required="isRequired"\n' +
    '	       ng-disabled="isReadonly"/>\n' +
    '	<span></span>\n' +
    '</label>\n' +
    '<label ng-if="!labelFirst" ng-class="labelClass" ng-repeat="item in repeatItems">\n' +
    '	<input type="radio" ng-model="$parent.$parent.model" name="{{name}}" ng-value="item.value"\n' +
    '	       ng-class="radioboxClass" ng-click="radioboxClick(item)" ng-required="isRequired"\n' +
    '	       ng-disabled="isReadonly"/>\n' +
    '	<span></span>\n' +
    '	{{item.label}}\n' +
    '</label>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-radio-row.html',
    '<div class="row form-group"\n' +
    '     ng-class="{ \'has-error\': formObject[options.fieldName].$invalid && formObject[options.fieldName].$dirty }">\n' +
    '	<label class="col-xs-12 col-sm-6 control-label" ng-class="labelClass" for="{{options.fieldId}}">{{options.fieldLabel}}</label>\n' +
    '\n' +
    '	<div class="col-xs-12 col-sm-6 value">\n' +
    '		<div class="radio row" id="{{options.fieldId}}">\n' +
    '			<tip-radio-group repeat-items="options.options"\n' +
    '			                 label-first="false"\n' +
    '			                 radiobox-click="options.change(model)"\n' +
    '			                 name="{{options.fieldName}}"\n' +
    '			                 model="model"\n' +
    '			                 label-class="pull-left"\n' +
    '			                 is-readonly="options.isReadonly"\n' +
    '			                 is-required="options.isRequired"></tip-radio-group>\n' +
    '		</div>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-select-row.html',
    '<div class="row form-group"\n' +
    '     ng-class="{ \'has-error\': formObject[options.fieldName].$invalid && formObject[options.fieldName].$dirty }">\n' +
    '	<label class="col-xs-12 col-sm-6 control-label" ng-class="labelClass" for="{{options.fieldId}}">{{options.fieldLabel}}</label>\n' +
    '\n' +
    '	<div class="col-xs-12 col-sm-6 value">\n' +
    '		<select kendo-drop-down-list\n' +
    '		        class="form-control"\n' +
    '		        id="{{options.fieldId}}"\n' +
    '		        name="{{options.fieldName}}"\n' +
    '		        k-data-text-field="\'label\'"\n' +
    '		        k-data-value-field="\'value\'"\n' +
    '		        k-option-label="options.kOptionLabel"\n' +
    '		        k-ng-model="model"\n' +
    '		        k-value-primitive="true"\n' +
    '		        k-data-source="options.options"\n' +
    '		        k-on-change="options.change(model)"\n' +
    '		        ng-required="options.isRequired"\n' +
    '		        ng-readonly="options.isReadonly">\n' +
    '		</select>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-text-row.html',
    '<div class="row form-group"\n' +
    '     ng-class="{ \'has-error\': (formObject[options.fieldName].$invalid && (formObject[options.fieldName].$dirty || (!formObject[options.fieldName].$dirty && model != \'\')))}">\n' +
    '	<label class="col-xs-12 col-sm-6 control-label" ng-class="labelClass" for="{{options.fieldId}}">{{options.fieldLabel}}</label>\n' +
    '\n' +
    '    <div class="col-xs-12 col-sm-6 value">\n' +
    '        <input type="{{options.type}}"\n' +
    '               class="form-control"\n' +
    '               id="{{options.fieldId}}"\n' +
    '               name="{{options.fieldName}}"\n' +
    '               ng-model="model"\n' +
    '               ng-trim="true"\n' +
    '               ng-pattern="options.pattern"\n' +
    '               ng-minlength="options.minLength"\n' +
    '               ng-maxlength="options.maxLength"\n' +
    '               ng-required="options.isRequired"\n' +
    '               ng-readonly="options.isReadonly"/>\n' +
    '        <i ng-if="options.tooltipMessage" class="glyphish-info tip-form-details-info icon-xs"\n' +
    '           tooltip-placement="top"\n' +
    '           uib-tooltip="{{options.tooltipMessage}}">\n' +
    '        </i>\n' +
    '    </div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/common/templates/tip-toaster-msg.html',
    '<div class="tip-toaster-messages">\n' +
    '	<div ng-repeat="message in toasterMessages">\n' +
    '		<div class="{{\'alert alert-\' + message.messageType}}">\n' +
    '\n' +
    '			{{message.text}}&nbsp;\n' +
    '			<a ng-show="message.linkObject.href" target="_blank" href="{{message.linkObject.href.link}}">{{message.linkObject.href.label}}</a>\n' +
    '			<a ng-show="message.linkObject.sref"\n' +
    '			   ng-attr-ui-sref="{{ message.linkObject.sref.link ? message.linkObject.sref.link : false }}">{{message.linkObject.sref.label}}</a>&nbsp;\n' +
    '\n' +
    '			<button type="button" class="close" ng-click="closeMessage(message)" aria-label="Close">\n' +
    '				<span aria-hidden="true">×</span>\n' +
    '			</button>\n' +
    '\n' +
    '		</div>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/dirty-check.component/tip-dirty-check-modal.html',
    '<div class="modal-header">\n' +
    '	<h1 class="modal-title">{{ data.title }}</h1>\n' +
    '	<i class="glyphish-close icon-sm tip-modal-close-button" role="button" ng-click="close()"></i>\n' +
    '</div>\n' +
    '<div class="modal-body" ng-class="modalBodyClass">\n' +
    '	<div>{{ data.message }}</div>\n' +
    '</div>\n' +
    '<div class="modal-footer" ng-class="modalFooterClass">\n' +
    '	<button class="btn btn-primary btn-width" type="button" ng-click="continue()">Continue</button>\n' +
    '	<button class="btn btn-secondary btn-width" type="button" ng-click="close()">Cancel</button>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/tipui-version/tipui-version-show.component/tipui-version-show.component.html',
    '<div class="pull-right" ng-if="vm.showVersions">\n' +
    '  <span style="font-size:0.7em;">Tip.UI {{vm.tipUIVersion}}</span>\n' +
    '  <br>\n' +
    '  <span style="font-size:0.7em;">Tip.Portal.UI {{vm.tipPortalVersion}}</span>\n' +
    '  <br>\n' +
    '  <span ng-if=\'vm.tipAAClientVersion\' style="font-size:0.7em;">TIP.AA.Client.UI {{vm.tipAAClientVersion}}</span>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/tip-grid.html',
    '<div class="row grid-actions">\n' +
    '	<div class="pull-right"\n' +
    '		 ng-init="anyStandardAction = (options.toolbarButtons.editableMode || options.toolbarButtons.columnManager || options.toolbarButtons.presetsManager || options.toolbarButtons.exportManager || options.toolbarButtons.refresh)">\n' +
    '		<tip-toolbar-full-search options="options" widget-id="widgetId"\n' +
    '								 class="pull-left {{!(options.toolbarButtons.customActions || anyStandardAction) ? \'search-single\' : \'\'}}"></tip-toolbar-full-search>\n' +
    '		<tip-toolbar-custom-actions></tip-toolbar-custom-actions>\n' +
    '		<span class="vertical-line"\n' +
    '			  ng-if="options.toolbarButtons.customActions && anyStandardAction"></span>\n' +
    '		<a class="btn btn-grid-action" role="button" ng-if="options.toolbarButtons.treeView">\n' +
    '			<i class="i-tree-view"></i>\n' +
    '		</a>\n' +
    '		<tip-toolbar-favorite></tip-toolbar-favorite>\n' +
    '		<a class="btn btn-grid-action" role="button" ng-if="options.toolbarButtons.lockAll">\n' +
    '			<i class="glyphish-locked"></i>\n' +
    '		</a>\n' +
    '		<tip-toolbar-most-recent></tip-toolbar-most-recent>\n' +
    '		<a class="btn btn-grid-action" role="button" ng-if="options.toolbarButtons.checkAll">\n' +
    '			<i class="glyphish-checkbox"></i>\n' +
    '		</a>\n' +
    '		<span class="vertical-line"\n' +
    '					ng-if="options.toolbarButtons.treeView || options.toolbarButtons.filterFavorites || options.toolbarButtons.lockAll || options.toolbarButtons.checkAll"></span>\n' +
    '		<tip-toolbar-edit-mode></tip-toolbar-edit-mode>\n' +
    '		<tip-toolbar-column></tip-toolbar-column>\n' +
    '		<tip-toolbar-presets></tip-toolbar-presets>\n' +
    '		<tip-toolbar-add-row></tip-toolbar-add-row>\n' +
    '		<tip-toolbar-export></tip-toolbar-export>\n' +
    '		<span class="vertical-line"\n' +
    '					ng-if="(options.toolbarButtons.editableMode || options.toolbarButtons.columnManager || options.toolbarButtons.presetsManager || options.toolbarButtons.exportManager) && options.toolbarButtons.refresh"></span>\n' +
    '		<tip-toolbar-refresh></tip-toolbar-refresh>\n' +
    '	</div>\n' +
    '</div>\n' +
    '\n' +
    '<div class="grid">\n' +
    '	<div class="grid-content no-header">\n' +
    '		<div ng-if="detailsTmplPath">\n' +
    '			<div ng-include="\'components/tipui/core/grid/templates/partials/grid-with-details.tpl.html\'"></div>\n' +
    '		</div>\n' +
    '		<div ng-if="!detailsTmplPath">\n' +
    '			<div ng-include="\'components/tipui/core/grid/templates/partials/grid.tpl.html\'"></div>\n' +
    '		</div>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-column-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-column widget-id="widgetId"></tip-manager-column>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-row-actions-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-row-actions actions="actions"\n' +
    '			                         item="item"\n' +
    '			                         most-recent-service="mostRecentService"\n' +
    '			                         refresh-grid="refreshGrid"\n' +
    '			                         grid-data-source="gridDataSource"></tip-manager-row-actions>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-save-presets-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-save-presets options="options"\n' +
    '			                          grid-data-source="gridDataSource"\n' +
    '			                          widget-id="widgetId"></tip-manager-save-presets>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-export-file-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-export-file></tip-manager-export-file>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-export-sub-file-popover" ng-if="detailsTmplPath">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-export-sub-file></tip-manager-export-sub-file>\n' +
    '		</script>\n' +
    '\n' +
    '		<tip-manager-batch-actions ng-if="showBatchManager"\n' +
    '		                           actions="options.batchActions"\n' +
    '		                           selected-items="selectedRows"\n' +
    '		                           counter-template="options.batchCounterNotice"\n' +
    '		                           most-recent-service="mostRecentService"\n' +
    '		                           refresh-grid="showMostRecent"\n' +
    '		                           grid-data-source="gridDataSource"></tip-manager-batch-actions>\n' +
    '\n' +
    '		<script type="text/ng-template">\n' +
    '			<tip-manager-favorite item="item"></tip-manager-favorite>\n' +
    '		</script>\n' +
    '	</div>\n' +
    '</div>\n' +
    '<div class="grid-footer"\n' +
    '	 ng-if="!editableMode && options.customFooterButtons && (customFooterButtons = (options.customFooterButtons | filter: isCustomButtonsModeReadable)).length != 0">\n' +
    '	<tip-toolbar-custom-buttons></tip-toolbar-custom-buttons>\n' +
    '</div>\n' +
    '<div class="grid-footer" ng-if="editableMode">\n' +
    '	<tip-toolbar-custom-buttons\n' +
    '			ng-if="options.customFooterButtons && (customFooterButtons = (options.customFooterButtons | filter: isCustomButtonsModeEditable)).length != 0">\n' +
    '	</tip-toolbar-custom-buttons>\n' +
    '	<button class="btn btn-secondary" ng-click="options.cancelBatchEditing()">Cancel</button>\n' +
    '	<button class="btn btn-primary" ng-click="options.saveBatchEditing()" ng-disabled="!options.tipSaveButtonEnabled">\n' +
    '		Save Changes\n' +
    '	</button>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/tip-tree-list.html',
    '<div class="row grid-actions">\n' +
    '	<div class="pull-right">\n' +
    '		<tip-toolbar-custom-actions></tip-toolbar-custom-actions>\n' +
    '		<span class="vertical-line"\n' +
    '			  ng-if="options.toolbarButtons.customActions"></span>\n' +
    '\n' +
    '		<a class="btn btn-grid-action" role="button" ng-if="options.toolbarButtons.lockAll">\n' +
    '			<i class="glyphish-locked"></i>\n' +
    '		</a>\n' +
    '		<a class="btn btn-grid-action" role="button" ng-if="options.toolbarButtons.checkAll">\n' +
    '			<i class="glyphish-checkbox"></i>\n' +
    '		</a>\n' +
    '		<span class="vertical-line"\n' +
    '			  ng-if="options.toolbarButtons.lockAll || options.toolbarButtons.checkAll"></span>\n' +
    '\n' +
    '		<tip-toolbar-column></tip-toolbar-column>\n' +
    '		<tip-toolbar-presets></tip-toolbar-presets>\n' +
    '		<tip-toolbar-export></tip-toolbar-export>\n' +
    '\n' +
    '        <span class="vertical-line"\n' +
    '			  ng-if="(options.toolbarButtons.columnManager || options.toolbarButtons.presetsManager || options.toolbarButtons.exportManager) && options.toolbarButtons.refresh"></span>\n' +
    '		<tip-toolbar-refresh></tip-toolbar-refresh>\n' +
    '	</div>\n' +
    '</div>\n' +
    '<div class="grid">\n' +
    '	<div class="grid-content no-header">\n' +
    '		<div ng-include="\'components/tipui/core/grid/templates/partials/tree-list.tpl.html\'"></div>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-column-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-column columns="options.columns" widget-id="widgetId"></tip-manager-column>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-row-actions-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-row-actions actions="actions"\n' +
    '			                         item="item"\n' +
    '			                         most-recent-service="mostRecentService"\n' +
    '			                         refresh-grid="refreshGrid"\n' +
    '			                         grid-data-source="gridDataSource"></tip-manager-row-actions>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-save-presets-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-save-presets options="options"\n' +
    '			                          grid-data-source="gridDataSource"\n' +
    '			                          item="item"\n' +
    '			                          widget-id="widgetId"></tip-manager-save-presets>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-export-file-popover">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-export-file></tip-manager-export-file>\n' +
    '		</script>\n' +
    '\n' +
    '		<script type="text/ng-template" id="manager-export-sub-file-popover" ng-if="detailsTmplPath">\n' +
    '			<div class="triangle"></div>\n' +
    '			<tip-manager-export-sub-file></tip-manager-export-sub-file>\n' +
    '		</script>\n' +
    '\n' +
    '		<tip-manager-batch-actions ng-if="showBatchManager"\n' +
    '		                           actions="options.batchActions"\n' +
    '		                           selected-items="selectedRows"\n' +
    '		                           counter-template="options.batchCounterNotice"\n' +
    '		                           most-recent-service="mostRecentService"\n' +
    '		                           refresh-grid="showMostRecent"\n' +
    '		                           grid-data-source="gridDataSource"></tip-manager-batch-actions>\n' +
    '\n' +
    '	</div>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/partials/grid-with-details.tpl.html',
    '<div kendo-grid="grid"\n' +
    '     id="{{widgetId}}"\n' +
    '     k-data-source="gridDataSource"\n' +
    '     k-options="options"\n' +
    '     k-rebind="options"\n' +
    '     k-ng-delay="gridDataSource">\n' +
    '	<div k-detail-template>\n' +
    '		<div ng-include="detailsTmplPath" class="grid-details-tpl"></div>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/partials/grid.tpl.html',
    '<div kendo-grid="grid"\n' +
    '     id="{{widgetId}}"\n' +
    '     k-data-source="gridDataSource"\n' +
    '     k-options="options"\n' +
    '     k-rebind="options"\n' +
    '     k-ng-delay="gridDataSource">\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/partials/tree-list.tpl.html',
    '<div kendo-tree-list="grid"\n' +
    '     id="{{widgetId}}"\n' +
    '     k-options="options"\n' +
    '     k-data-source="gridDataSource"\n' +
    '     k-rebind="options"\n' +
    '     k-ng-delay="gridDataSource">\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-batch-actions.html',
    '<div class="batch-actions id-{{$id}} row">\n' +
    '	<div class="row">\n' +
    '		<div class="col-xs-12">\n' +
    '			<div class="pull-left">\n' +
    '				<p><strong>Batch Actions</strong></p>\n' +
    '			</div>\n' +
    '			<div class="pull-right">\n' +
    '				<p class="medium">{{counterMessage}}</p>\n' +
    '			</div>\n' +
    '		</div>\n' +
    '	</div>\n' +
    '	<div class="row">\n' +
    '		<div class="col-xs-12">\n' +
    '			<div class="pull-left">\n' +
    '				<span ng-repeat="action in actions">\n' +
    '									<a tooltip-placement="top"\n' +
    '										 uib-tooltip="{{action.tooltip}}"\n' +
    '										 tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '										 class="btn btn-grid-action"\n' +
    '										 ng-click="confirm(action)"\n' +
    '										 ng-class="{ \'active\': selectedAction === action }"\n' +
    '										 tip-compile-html="action.icon"></a>\n' +
    '				</span>\n' +
    '			</div>\n' +
    '			<div ng-if="selectedAction.inlineInput && selectedAction.inlineInput !== \'\' && showInlineInput" class="inlineBatchActionInput">\n' +
    '				<span tip-compile-html="selectedAction.inlineInput.template"/>\n' +
    '				{{newInlineValue}}\n' +
    '				<input type="text" id="newValueField"\n' +
    '							 class="form-control"\n' +
    '							 ng-model="newInlineValue"\n' +
    '							 ng-minlength="selectedAction.inlineInput.minLength"\n' +
    '							 ng-maxlength="selectedAction.inlineInput.maxLength"\n' +
    '							 ng-required="selectedAction.inlineInput.isRequired"/>\n' +
    '			</div>\n' +
    '			<div class="pull-right">\n' +
    '				<button class="btn btn-secondary" ng-click="cancel()">CANCEL</button>\n' +
    '				<button class="btn btn-primary" ng-click="applyAction()" ng-disabled="!isApplyEnabled()">APPLY</button>\n' +
    '			</div>\n' +
    '		</div>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-column.html',
    '<div class="ns-popover-tooltip">\n' +
    '	<div class="popover-content">\n' +
    '		<h4>Column Manager</h4>\n' +
    '\n' +
    '		<div class="column-manager" ng-if="!groupModeEnabled">\n' +
    '			<ul ng-repeat="columns in $parent.decoupledColumns">\n' +
    '				<li ng-repeat="item in columns"\n' +
    '				    ng-class="{true : \'k-state-disabled\', \'false\' : \'\'}[item.hideDisabled]">\n' +
    '					<tip-checkbox checkbox-class="k-form-checkbox-row"\n' +
    '					              name="{{item.title}}-visibility"\n' +
    '					              title="{{item.title}}"\n' +
    '					              model="item.hidden"\n' +
    '					              true-value="false"\n' +
    '					              false-value="true"\n' +
    '					              ng-disabled="item.hideDisabled"\n' +
    '					              ng-click="checkboxClick(item)"></tip-checkbox>\n' +
    '				</li>\n' +
    '			</ul>\n' +
    '		</div>\n' +
    '    <div class="column-group-manager" ng-if="groupModeEnabled">\n' +
    '      <div ng-repeat="group in $parent.decoupledColumns" class="column-group">\n' +
    '        <span class="column-group-title">{{group.groupName}}</span>\n' +
    '        <div class="column-group-chunk" ng-repeat="columnChunk in group.children">\n' +
    '          <ul ng-repeat="column in columnChunk">\n' +
    '            <li>\n' +
    '              <tip-checkbox checkbox-class="k-form-checkbox-row"\n' +
    '                            name="{{column.title}}-visibility"\n' +
    '                            title="{{column.title}}"\n' +
    '                            model="column.hidden"\n' +
    '                            true-value="false"\n' +
    '                            false-value="true"\n' +
    '                            ng-disabled="column.hideDisabled"\n' +
    '                            ng-click="checkboxClick(column)"></tip-checkbox>\n' +
    '            </li>\n' +
    '          </ul>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '\n' +
    '    </div>\n' +
    '	</div>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-export-file.html',
    '<div ng-if="isExportAllowed()" class="ns-popover-tooltip">\n' +
    '	<div class="popover-content">\n' +
    '		<ul>\n' +
    '			<li ng-show="isDefaultExcelExportShown()" ng-click="exportExcel()">Export to Excel</li>\n' +
    '			<li ng-show="isDefaultPdfExportShown()" ng-click="exportPDF()">Export to PDF</li>\n' +
    '			<li ng-repeat="item in $parent.options.export.custom" ng-click="export(item)">\n' +
    '				{{item.title}}\n' +
    '			</li>\n' +
    '		</ul>\n' +
    '	</div>\n' +
    '</div>\n' +
    '<div ng-if="!isExportAllowed()" class="ns-popover-tooltip">\n' +
    '	<div class="popover-content">\n' +
    '		<ul>\n' +
    '			<li ng-show="isDefaultExcelExportShown()" disabled="disabled">Export to Excel</li>\n' +
    '			<li ng-show="isDefaultPdfExportShown()" disabled="disabled">Export to PDF</li>\n' +
    '			<li disabled="disabled" ng-repeat="item in $parent.options.export.custom">\n' +
    '				{{item.title}}\n' +
    '			</li>\n' +
    '		</ul>\n' +
    '	</div>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-export-sub-file.html',
    '<div class="ns-popover-tooltip">\n' +
    '	<div class="popover-content">\n' +
    '		<ul>\n' +
    '			<li ng-click="exportSubGridExcel(masterId)">Export to Excel</li>\n' +
    '			<li ng-click="exportSubGridPDF(masterId)">Export to PDF</li>\n' +
    '		</ul>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-favorite.html',
    '<span tabindex="0"  ng-click="customAction($event)"  ng-model="model" role="button">\n' +
    '  <i class="icon-sm glyphish-star{{ model ? \'-filled\': \'\'}}"></i>\n' +
    '</span>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-row-action-menu.html',
    '<span ng-if="shouldActionItemMenuBeEnabled(actions)">\n' +
    '	<span class="grid-action-button"\n' +
    '	      ng-class="{\'disabled\' : disabled}"\n' +
    '	      ns-popover="!disabled"\n' +
    '	      ns-popover-template="manager-row-actions-popover"\n' +
    '	      ns-popover-trigger="click"\n' +
    '	      ns-popover-placement="{{popupPosition || \'right|bottom\'}}"\n' +
    '	      ns-popover-theme="ns-popover-tooltip-theme"\n' +
    '	      ns-popover-hide-on-button-click="true"\n' +
    '	      ns-popover-hide-on-inside-click="true"\n' +
    '	      ns-popover-timeout="0">\n' +
    '        <i class="caret grid-caret"></i>\n' +
    '	</span>\n' +
    '</span>\n' +
    '\n' +
    '<span ng-if="!shouldActionItemMenuBeEnabled(actions)">\n' +
    '	<span class="grid-action-button"\n' +
    '	      style="cursor: not-allowed; background-color: #eff2f9"\n' +
    '	      tooltip-placement="right"\n' +
    '				tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '				tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '	      uib-tooltip="No actions available">\n' +
    '        <i class="caret grid-caret" style="opacity: 0.65; filter: alpha(opacity=65);"></i>\n' +
    '	</span>\n' +
    '</span>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-row-actions.html',
    '<div class="ns-popover-tooltip">\n' +
    '	<div class="popover-content">\n' +
    '		<ul class="actions">\n' +
    '			<li ng-repeat="action in actions | filter: actionIsAvailable"\n' +
    '                ng-click="callAction(action)"\n' +
    '                ng-show="actionIsVisible(action)"\n' +
    '                ng-disabled="!actionIsEnabled(action)">\n' +
    '				<span tip-compile-html="action.icon"/>{{action.title}}\n' +
    '			</li>\n' +
    '		</ul>\n' +
    '	</div>\n' +
    '</div>');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/managers/tip-manager-save-presets.html',
    '<div class="ns-popover-tooltip" ng-hide="widgetError" style="padding-bottom: 0;">\n' +
    '	<div class="popover-content">\n' +
    '		<div class="data-content">\n' +
    '			<div class="row">\n' +
    '				<div class="col-sm-8">\n' +
    '					<input type="text" id="tip-preset-name" tip-key-bind="{ ENTER: \'saveNewPreset()\' }" value="" class="form-control"\n' +
    '					       placeholder="Preset name" ng-model="presetName" required validation-message="Enter {0}"/>\n' +
    '				</div>\n' +
    '				<div class="col-sm-4">\n' +
    '					<button class="btn btn-primary" ng-click="saveNewPreset()"\n' +
    '					        ng-disabled="validateNewPresetName()">\n' +
    '						Save\n' +
    '					</button>\n' +
    '				</div>\n' +
    '			</div>\n' +
    '		</div>\n' +
    '	</div>\n' +
    '	<div class="popover-content">\n' +
    '		<div class="data-content">\n' +
    '			<!--<div class="row grid-actions"><h3>{{presetHeader? presetHeader : "Saved Grid Presets"}}</h3></div>-->\n' +
    '			<div class="save-preset">\n' +
    '				<form name="myFormEx">\n' +
    '					<ul class="presets">\n' +
    '						<li class="preset row grid-actions" ><h3>System Presets</h3></li>\n' +
    '						<li class="preset row default" ng-repeat="preset in systemPresets | limitTo:SYSTEM_PRESET_COUNT">{{preset.name}}\n' +
    '							<div class="col-sm-1" >\n' +
    '								<label>\n' +
    '									<input name="tip-preset"\n' +
    '									       type="radio"\n' +
    '									       ng-change="changePreset(true)"\n' +
    '									       ng-model="$parent.selectedPreset"\n' +
    '									       ng-value="preset" style="display: none !important;"/>\n' +
    '									<span></span>&nbsp;&nbsp;\n' +
    '								</label>\n' +
    '							</div>\n' +
    '						</li>\n' +
    '						<li class="preset row grid-actions" ><h3>My Presets</h3></li>\n' +
    '						<li class="preset row default" ng-repeat="preset in userPresets | orderBy: [\'-updatetedAt\'] | limitTo:15">\n' +
    '							<div class="col-sm-1" >\n' +
    '								<label>\n' +
    '									<input name="tip-preset"\n' +
    '									       type="radio"\n' +
    '									       ng-change="changePreset(true)"\n' +
    '									       ng-model="$parent.selectedPreset"\n' +
    '									       ng-value="preset" style="display: none !important;"/>\n' +
    '									<span></span>&nbsp;&nbsp;\n' +
    '								</label>\n' +
    '							</div>\n' +
    '							<div class="col-sm-7 tip-preset-name" ng-class="{ \'favorite-preset-label\': preset.isDefault}">\n' +
    '								<div class="tip-preset-name-container" ng-if="preset.name.length <= 20">{{preset.name | limitTo: 20}}</div>\n' +
    '								<div uib-tooltip="{{preset.name}}"\n' +
    '									ng-if="preset.name.length > 20"\n' +
    '									tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '									tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '									tooltip-placement="top"\n' +
    '									class="tip-long-preset-name">\n' +
    '									{{preset.name | limitTo: 20}}{{preset.name.length > 20 ? \' ...\' : \'\'}}\n' +
    '								</div>\n' +
    '							</div>\n' +
    '							<div class="col-sm-3 icons">\n' +
    '								<button\n' +
    '										aria-label="Close" ng-click="deletePreset(preset)" uib-tooltip="Delete Preset"\n' +
    '										tooltip-append-to-body="true"\n' +
    '										tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '										tooltip-class=\'{{(options.tipTooltip.isWhite ? "white " : "") + "ns-popover-tooltip-theme"}}\'\n' +
    '										type="button" class="close" style="padding-left: 7px;">\n' +
    '									<span class="glyphish-close"></span>\n' +
    '								</button>\n' +
    '								<span>\n' +
    '									<button ng-if="preset.isDefault" href uib-tooltip="Default Preset"\n' +
    '									        tooltip-append-to-body="true"\n' +
    '													tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '													tooltip-class=\'{{(options.tipTooltip.isWhite ? "white " : "") + "ns-popover-tooltip-theme"}}\'\n' +
    '									        type="button" class="close"\n' +
    '									        ng-click="changeDefaultStatus(preset)">\n' +
    '										<span class="glyphish-star-filled"></span>\n' +
    '									</button>\n' +
    '									<button ng-if="!preset.isDefault" href uib-tooltip="Set as default"\n' +
    '									        tooltip-append-to-body="true"\n' +
    '													tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '													tooltip-class=\'{{(options.tipTooltip.isWhite ? "white " : "") + "ns-popover-tooltip-theme"}}\'\n' +
    '									        type="button" class="close"\n' +
    '									        ng-click="changeDefaultStatus(preset)">\n' +
    '										<span class="glyphish-star"></span>\n' +
    '									</button>\n' +
    '								</span>\n' +
    '							</div>\n' +
    '						</li>\n' +
    '					</ul>\n' +
    '				</form>\n' +
    '			</div>\n' +
    '		</div>\n' +
    '	</div>\n' +
    '	<div class="popover-content" style="border-top: 1px solid #d8dbdf;">\n' +
    '		<div class="data-content">\n' +
    '			Total User Presets: {{customPresetsAmount}} | Maximum: {{CUSTOM_PRESET_COUNT}}\n' +
    '		</div>\n' +
    '	</div>\n' +
    '</div>\n' +
    '<div class="ns-popover-tooltip" ng-show="widgetError">\n' +
    '	<div class="popover-content">\n' +
    '		<div class="data-content">\n' +
    '			{{widgetError}}\n' +
    '		</div>\n' +
    '	</div>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-add-row.html',
    '<a uib-tooltip="Add Row"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   tooltip-placement="top"\n' +
    '   tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ng-if="options.toolbarButtons.addRow"\n' +
    '   ng-click="(!editableMode && !inlineEditing) && addRow()">\n' +
    '   <i class="glyphish-plus icon-md"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-column.html',
    '<a uib-tooltip="Add/Remove Optional Columns"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   tooltip-placement="top"\n' +
    '   tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ns-popover="!editableMode && !inlineEditing"\n' +
    '   ns-popover-template="manager-column-popover"\n' +
    '   ns-popover-trigger="click"\n' +
    '   ns-popover-placement="bottom|right"\n' +
    '   ns-popover-theme="ns-popover-tooltip-theme"\n' +
    '   ng-if="options.toolbarButtons.columnManager">\n' +
    '	<i class="glyphicon glyphish-column-manager icon-md"></i>\n' +
    '	<!--<i ng-show="!loading" class="glyphicon glyphicon-none"></i>-->\n' +
    '	<!--<i ng-show="loading" class="glyphicon glyphish-refresh-2-filled glyphicon-spin"></i>-->\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-action.html',
    '<li ng-if="!action.isHidden">\n' +
    '  <!-- two elements are needed to avoid jump of tooltip when action.title and action.titlePressed have different length. BUG 131377  -->\n' +
    '    <a ng-if=\'isActive\'\n' +
    '       class="btn btn-grid-action active"\n' +
    '       uib-tooltip="{{ action.titlePressed }}"\n' +
    '       tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '       tooltip-placement="top"\n' +
    '       tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '       tooltip-append-to-body="true"\n' +
    '       role="button"\n' +
    '       ng-click="clickCustomAction()">\n' +
    '        <i class="{{ action.iconClass + \'-filled\' }} icon-md glyphicon"\n' +
    '           ng-mouseenter="isEnabled && (isHovered = true)"\n' +
    '           ng-mouseleave="isEnabled && (isHovered = false)">\n' +
    '        </i>\n' +
    '    </a>\n' +
    '    <a ng-if=\'!isActive\'\n' +
    '       class="btn btn-grid-action"\n' +
    '       uib-tooltip="{{ action.title }}"\n' +
    '       tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '       tooltip-placement="top"\n' +
    '       tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '       tooltip-append-to-body="true"\n' +
    '       role="button"\n' +
    '       ng-if="!action.isHidden"\n' +
    '       ng-click="clickCustomAction()">\n' +
    '        <i class="{{(isHovered) ?  (action.iconClass + \'-filled\') : action.iconClass}} icon-md glyphicon"\n' +
    '           ng-mouseenter="isEnabled && (isHovered = true)"\n' +
    '           ng-mouseleave="isEnabled && (isHovered = false)">\n' +
    '        </i>\n' +
    '    </a>\n' +
    '</li>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-actions.html',
    '<ul ng-if="options.toolbarButtons.customActions">\n' +
    '    <tip-toolbar-custom-action ng-repeat="action in options.toolbarButtons.customActions"\n' +
    '                               action="action"\n' +
    '                               is-active="actives[$index]"\n' +
    '                               is-enabled="!editableMode && !inlineEditing"\n' +
    '    </tip-toolbar-custom-action>\n' +
    '</ul>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-custom-buttons.html',
    '<ul>\n' +
    '    <li ng-repeat="button in customFooterButtons">\n' +
    '        <button class="btn {{button.styleClass}}" ng-click="button.callback && button.callback()">{{button.title}}</button>\n' +
    '    </li>\n' +
    '</ul>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-edit-mode.html',
    '<a uib-tooltip="Bulk Inline Edit"\n' +
    '	 tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '	 tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   tooltip-placement="top"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ng-class="{true: \'active\', false: \'\'}[editableMode]"\n' +
    '   ng-click="!editableMode && options.toggleEditableButton()"\n' +
    '   ng-if="options.toolbarButtons.editableMode">\n' +
    '	<i class="glyphish-pencil icon-md"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-export.html',
    '<a ng-if="options.toolbarButtons.exportManager"\n' +
    '   uib-tooltip="Export"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   tooltip-placement="top"\n' +
    '   tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ns-popover="!editableMode && !inlineEditing"\n' +
    '   ns-popover-template="manager-export-file-popover"\n' +
    '   ns-popover-trigger="click"\n' +
    '   ns-popover-placement="bottom"\n' +
    '   ns-popover-theme="ns-popover-tooltip-theme">\n' +
    '	<i class="glyphish-download icon-md"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-favorite.html',
    '<a ng-if="options.toolbarButtons.filterFavorites"\n' +
    '   class="btn btn-grid-action"\n' +
    '   ng-class="{true: \'active\', false: \'\'}[filteredFavorite]"\n' +
    '   role="button"\n' +
    '   uib-tooltip="Filter Favorites"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '	 tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   ng-click="(!editableMode && !inlineEditing) && filterFavorite()">\n' +
    '	<i class="icon-xs glyphish-star"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-full-search.html',
    '<div class="full-search-form-container" ng-if="isSearchEnabled()">\n' +
    '    <form name="searchForm" >\n' +
    '        <input\n' +
    '                type="text"\n' +
    '                class="form-control"\n' +
    '                placeholder="search.."\n' +
    '                ng-model="search.value"\n' +
    '                ng-model-options=\'{ debounce: 1500 }\'\n' +
    '                ng-change="search()"\n' +
    '                ng-model-options="searchOptions">\n' +
    '    </form>\n' +
    '</div>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-most-recent.html',
    '<a class="btn btn-grid-action"\n' +
    '   ng-class="{true: \'active\', false: \'\'}[showMostRecent]"\n' +
    '   role="button"\n' +
    '   uib-tooltip="Most Recent"\n' +
    '	 tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   ng-click="(!editableMode && !inlineEditing) && toggleMostRecent()"\n' +
    '   ng-if="options.toolbarButtons.mostRecent && mostRecentService">\n' +
    '	<i class="glyphish-clock"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-presets.html',
    '<a ng-if="options.toolbarButtons.presetsManager"\n' +
    '   uib-tooltip="Presets"\n' +
    '	 tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   tooltip-placement="top"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ns-popover="!editableMode && !inlineEditing"\n' +
    '   ns-popover-template="manager-save-presets-popover"\n' +
    '   ns-popover-trigger="click"\n' +
    '   ns-popover-placement="bottom|right"\n' +
    '   ns-popover-theme="ns-popover-tooltip-theme">\n' +
    '	<i class="glyphish-grid-presets icon-md"></i>\n' +
    '</a>\n' +
    '');
}]);
})();

(function(module) {
try { module = angular.module('tipui.core.templates'); }
catch(err) { module = angular.module('tipui.core.templates', []); }
module.run(['$templateCache', function($templateCache) {
  'use strict';
  $templateCache.put('components/tipui/core/grid/templates/toolbar/tip-toolbar-refresh.html',
    '<a ng-if="options.toolbarButtons.refresh"\n' +
    '   uib-tooltip="Refresh"\n' +
    '   tooltip-append-to-body="true"\n' +
    '   tooltip-class=\'{{options.tipTooltip.isWhite ? "white" : ""}}\'\n' +
    '   tooltip-placement="top"\n' +
    '   tooltip-popup-delay="{{options.tipTooltip.tooltipDelay}}"\n' +
    '   class="btn btn-grid-action"\n' +
    '   role="button"\n' +
    '   ng-click="(!editableMode && !inlineEditing) && refresh()">\n' +
    '	<i class="glyphish-refresh-1 icon-md"></i>\n' +
    '</a>\n' +
    '');
}]);
})();
