(function () {
    'use strict';

    function RestrictionsManagerHelper($injector, tipSecurity) {
        return {
            createSimpleDataSource: createSimpleDataSource,
            typesAndUrls: function (securableSetTypes, moduleId) {
                var configuration = $injector.get('portalConfigManager');
                var authService = $injector.get('tip.aa.oidc.authService');
                return {
                    getCurrentUrl: function (selectedType) {
                        return getCurrentUrl(securableSetTypes, moduleId, selectedType, configuration, tipSecurity, authService);
                    },
                    getCustomFilter: function (selectedType) {
                        return getCustomFilter(securableSetTypes, moduleId, selectedType, configuration, tipSecurity);
                    },
                    getTypeById: function (typeId) {
                        return getTypeById(securableSetTypes, typeId);
                    },
                    getDataFieldName: function (typeId) {
                        if (typeId === tipSecurity.RESOURCE_TYPE.LOCAL_CLIENT || typeId === tipSecurity.RESOURCE_TYPE.GLOBAL_CLIENT) {
                            return capitalizeFirstLetter(getTypeById(securableSetTypes, typeId).dataField);
                        } else {
                            return getTypeById(securableSetTypes, typeId).dataField;
                        }
                    }
                };
            },
            adjustDropDownWidth: adjustDropDownWidth,
            newSSItems: newSSItems,
            updateSS: updateSS,
            init_CommonMode: init_CommonMode,
            _saveChanges: _saveChanges,
            init_getDataSources: init_getDataSources,
            getCurrentSecurableSet: getCurrentSecurableSet,
            capitalizeFirstLetter: capitalizeFirstLetter
        };
    }

    RestrictionsManagerHelper.$inject = ['$injector', 'tipSecurity'];


    angular
        .module('tip.portal.components.aa.restrictions-manage')
        .factory('tip.portal.components.aa.restrictions-manage.helper', RestrictionsManagerHelper);

    function getCurrentSecurableSet(options) {
        var relatedEntity_id = options.relatedEntity_id;
        var isAdd = options.subMode === 'add';
        var _k = options.keys;

        var authStatements_filter = isAdd ?
            function (item) {
                return item[_k.relEntityId];
            } :
            function (item) {
                return item[_k.relEntityId] === relatedEntity_id;
            };
        return _.find(options.entity.authStatements, authStatements_filter).tipSecurableSet;
    }

    /**
     * Return function for then() to retrieve all related data about Securable Items by Id inside restriction/securableSet
     *
     * @param  {[type]} $injector     [description]
     * @param  {[type]} $scope        [description]
     * @param  {[type]} options       [description]
     * @return {Function -> Array(Promise, Array)}  Array where [0] - Promise for all calls to retrieve Securable Items details, [1] Securible Sets
     */
    function _processSecurableSetItems($injector, $scope, options) {
        var paginalHttpService = $injector.get('tip.portal.components.aa.api.paginalHttpService');

        function generateUrl(o) {
            function _gFilter(ids) {
                return _.map(ids, function (id) {
                    return 'id+eq+' + id;
                }).join('+or+');
            }

            var authService = $injector.get('tip.aa.oidc.authService');
            var url = o.url || getCurrentUrl(o.securableSetTypes, o.options.moduleId, o.restriction.type.id, o.portalConfigManager, o.tipSecurity, authService),
                filter = o.filter || getCustomFilter(o.securableSetTypes, o.options.moduleId, o.restriction.type.id, o.portalConfigManager, o.tipSecurity) || '';

            var result = [];
            var MAX_URL = o.MAX_URL || paginalHttpService.MAX_URL;
            if (url.indexOf('?') > -1) {
                url += '&';
            } else {
                url += '?';
            }
            filter = filter ? filter : '$filter=';

            var current_length = url.length + filter.length + '&$top=XX'.length;

            var ids_l = o.restriction.ids.length;

            var full_length = current_length + (ids_l * ('id+eq++or+'.length + o.restriction.ids[0].length) - '+or+'.length);

            if (full_length > MAX_URL) {
                // have to split into chunks
                var bigger_in = Math.round(full_length / MAX_URL) + 1;
                // oData filter count restriction
                var arraysize = Math.round(ids_l / bigger_in);
                arraysize= arraysize>20  ?20 : arraysize;
                var arrOfIds = _.chunk(o.restriction.ids, arraysize);

                result = _.map(arrOfIds, function (ids) {
                    return url + filter + _gFilter(ids) + '&$top=' + ids.length;
                });

            } else {
                result = [url + filter + _gFilter(o.restriction.ids) + '&$top=' + o.restriction.ids.length];
            }

            return result;
        }

        return function (activeRestrictions) {
            var defers = [];
            var portalConfigManager = $injector.get('portalConfigManager');
            var tipSecurity = $injector.get('tipSecurity');
            var $q = $injector.get('$q');
            if (activeRestrictions.length) {
                activeRestrictions.forEach(function (restriction, index) {
                    var pr;
                    if (restriction.securableSetId) {
                        var url, filter, rType, usePagination,
                            pTop = 50; //page size
                        rType = getTypeById($scope.securableSetTypes, restriction.type.id);
                        if (rType.id === tipSecurity.SECURABLE_TYPE.UI_COMPONENT) {
                            var securableSetItems = $q.defer();
                            securableSetItems.resolve(_.map(restriction.ids, function (item) {
                                var c = tipSecurity.getUIComponentById(item);
                                return {
                                    Id: item,
                                    _$title: c._$title,
                                    entityType: c.entityType,
                                    entityTypeName: c.entityTypeName
                                };
                            }));
                            pr = securableSetItems.promise;

                        } else {
                            if (!rType.tipModuleId) {// have to use new SDS APIs
                                url = generateUrl({
                                    securableSetTypes: $scope.securableSetTypes,
                                    options: options,
                                    restriction: restriction,
                                    portalConfigManager: portalConfigManager,
                                    tipSecurity: tipSecurity,
                                    url: getSDSUrl($scope.securableSetTypes, options.moduleId, restriction.type.id, restriction.securableSetId, portalConfigManager),
                                    MAX_URL: 1000
                                });
                            } else {
                                url = generateUrl({
                                    securableSetTypes: $scope.securableSetTypes,
                                    options: options,
                                    restriction: restriction,
                                    portalConfigManager: portalConfigManager,
                                    tipSecurity: tipSecurity,
                                     MAX_URL: 1000
                                });
                            }

                            var rSimpleList = [];
                            pr = paginalHttpService.getAll(url).then(function (responses) {
                                responses.forEach(function (response) {
                                    if (response.value || response.DataPage) {
                                        var data = response.value || response.DataPage;
                                        data.forEach(function (item) {
                                            item.entityType = restriction.type.id;
                                            item.entityTypeName = restriction.type.name;
                                            item.restrictionId = restriction.id;
                                            item._$title = item[restriction.type.dataField];
                                            rSimpleList.push(item);
                                        });
                                    }
                                });
                                return rSimpleList;
                            });
                        }

                        defers.push(pr);
                    } else {
                        defers.push([[]]); // empty array inside empty array == no results
                    }
                });
            }
            return defers;
        };
    }

    /**
     * Create new SecurableSetItem.ids set
     * @param  {[type]} new_r [description]
     * @param  {[type]} item  [description]
     * @return {[type]}       [description]
     */
    function newSSItems(new_r, item) {
        var tmp = {};
        new_r.forEach(function (t) {
            if (!tmp[t.entityType]) {
                tmp[t.entityType] = [];
            }
            tmp[t.entityType].push(t);
        });
        _.forEach(tmp, function (set, key) {
            item.tipSecurableSet.items.push({
                typeId: key,
                ids: _.map(set, function (t) {
                    return t.id;
                })
            });
        });
    }

    /**
     * Update Securible Set
     * @param  {[type]} item         [description]
     * @param  {[type]} restrictions [description]
     * @return {[type]}              [description]
     */
    function updateSS(item, restrictions) {
        var new_data;
        if (item.tipSecurableSet.items.length > 0) {
            item.tipSecurableSet.items.forEach(function (r) {
                var typedRestrictions = _.filter(restrictions, function (t) {
                    return t.entityType === r.typeId;
                });
                // remove id for updating item on server side
                delete r.id;
                r.ids = _.map(typedRestrictions, function (t) {
                    return t.id;
                });
            });
            new_data = _.filter(restrictions, function (r) {
                return !_.some(item.tipSecurableSet.items, function (t) {
                    return t.typeId === r.entityType;
                });
            });
        } else {
            new_data = restrictions;
        }
        if (new_data.length > 0) {
            newSSItems(new_data, item);
        }
    }

    function createSimpleDataSource(data) {
        return new kendo.data.DataSource({
            data: data,
            schema: {
                model: {
                    id: 'id'
                }
            }
        });
    }

    function getSDSUrl(securableSetTypes, moduleId, selectedType, setId, configuration) {
        return getDataByType(securableSetTypes, moduleId, selectedType, configuration, function (currentType, endpointConfiguration) {
            // dynamic modules (created using Platform Admin) don't have endpoint configuration
            if (endpointConfiguration) {
                if (currentType.route.indexOf('clients') < 0) {
                    return correctDomainUrl(endpointConfiguration.endpoint) + currentType.route + '/SecurableSet?id=' + setId + '&' + getSelect(currentType, false) + getExpand(currentType.attributes, false);
                } else {
                    var route = currentType.route.replace('GlobalClients', 'GetGlobalSecurableSet');
                    route = route.replace('LocalClients', 'GetLocalSecurableSet');
                    return correctDomainUrl(endpointConfiguration.endpoint) + route + '?id=' + setId + '&' + getSelect(currentType, false) + getExpand(currentType.attributes, false);
                }
            } else {
                // FIXME return empty string as per original behavior
                return '';
            }
        });
    }

    function getCurrentUrl(securableSetTypes, moduleId, selectedType, configuration, tipSecurity, authService) {
        return getDataByType(securableSetTypes, moduleId, selectedType, configuration, function (currentType, endpointConfiguration) {
            // dynamic modules (created using Platform Admin) don't have endpoint configuration
            if (endpointConfiguration) {
                var url = correctDomainUrl(endpointConfiguration.endpoint);
   
                if (currentType.resourceTypeId === tipSecurity.RESOURCE_TYPE.LOCAL_CLIENT || currentType.resourceTypeId === tipSecurity.RESOURCE_TYPE.GLOBAL_CLIENT) {
                    url += currentType.route + '/Search?' + getSelect(currentType, true) + getExpand(currentType.attributes, true);
                } else  {
                    url += currentType.route + '?' + getSelect(currentType, false) + getExpand(currentType.attributes, false);
                }
    
                // retrieving items supports pagination,
                // but for older API's where needed items listed as $filter GET argument one by one,
                // specially for `entities` its is shorter to request all items in one call
                if (currentType.route === 'entities' && !currentType.filter) {
                    url += '&showAll=true';
                }
                return url;
            } else {
                var endpoint = currentType.route + '?' + getSelect(currentType, false) + getExpand(currentType.attributes, false);
                // apply route authorization settings
                if (currentType.allowAnonymous === false) {
                    var aep = authService.apiEndPoint,
                        r = currentType.route;
                    if (aep.indexOf(r) === -1) {
                        aep.push(r);
                    }
                }
                return endpoint;
            }
        });
    }

    function getSelect(currentType, isCapitalize) {
        var _attributes = currentType.attributes
            .filter(function(item) {
                return item.name.split('.').length === 1;
            })
            .map(function(item) {
                return isCapitalize ? capitalizeFirstLetter(item.name) : item.name;
            }).join(',');

        return '$select=Id,' + _attributes;
    }

    function getExpand(attributes, isCapitalize) {
        var _attributes = attributes
            .filter(function(item) {
                return item.name.split('.').length > 1;
            })
            .map(function(item) {
                return isCapitalize ? capitalizeFirstLetter(item.name.split('.')[0]) : item.name.split('.')[0];
            }).join(',');

        return _attributes ? ('&$expand=' + _attributes) : '';
    }

    function capitalizeFirstLetter(string) {
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    function getCustomFilter(securableSetTypes, moduleId, selectedType, configuration, tipSecurity) {
        return getDataByType(securableSetTypes, moduleId, selectedType, configuration, function (currentType) {
            if (currentType.filter) {
                return {operator: 'custom_filter', value: currentType.filter};
            }
        });
    }

    function getTypeById(securableSetTypes, typeId) {
        return _.find(securableSetTypes, function (item) {
            return item.resourceTypeId === typeId;
        });
    }

    function getDataByType(securableSetTypes, moduleId, typeId, configuration, getData) {
        var currentType = getTypeById(securableSetTypes, typeId);
        if (currentType) {
            // hardcoded ccId for now
            var id = currentType.tipModuleId ? currentType.tipModuleId : 'f2d13e71-2451-4071-bfd9-18c100724bcd';
            // return current url
            return getData(currentType, configuration.getEndpointObjectByModuleID(id));
        }
        return '';
    }

    function correctDomainUrl(url) {
        if (url[url.length - 1] !== '/' && url[url.length - 1] !== '\\') {
            url = url + '/';
        }

        return url;
    }

    /**
     * init dialog for Add Role to User case
     * @return {Promise}           Resolving by restrictions list [{id, ids[], type{}}]
     */
    function init_CommonMode($injector, $scope, $helper, options, prSecurableTypes) {
        var ENTITY_COMPONENTS = {
            dropdown: 'tip.portal/components/tip.aa.components/restrictions-manage/restrictions-manage/entity-components/dropdown.html',
            grid: 'tip.portal/components/tip.aa.components/restrictions-manage/restrictions-manage/entity-components/grid.html'
        };

        _.forEach(options.strings, function (text, key) {
            $scope[key] = text;
        });

        var _k = options.keys;

        var isEdit = options.subMode === 'edit';
        var isAdd = options.subMode === 'add';
        var relatedEntity_id = options.relatedEntity_id;

        if (isEdit) {
            $scope.selectedEntity.value = {id: relatedEntity_id};
        }

        $scope.modeAddNew = isAdd;

        if (ENTITY_COMPONENTS.hasOwnProperty(options.entityComponent.toLowerCase())) {
            $scope.entityComponent = ENTITY_COMPONENTS[options.entityComponent.toLowerCase()];
        }

        var authStatements_filter = isAdd ?
            function (item) {
                return item[_k.relEntityId];
            } :
            function (item) {
                return item[_k.relEntityId] === relatedEntity_id;
            };

        var $q = $injector.get('$q');

        var result = $q.all([prSecurableTypes]).then(function () {
            var result = [];
            var authStatements = _.filter(options.entity.authStatements, authStatements_filter);

            _.forEach(authStatements, function (item) {
                if (item.tipSecurableSet) {
                    var id = item.tipSecurableSet.id;
                    item.tipSecurableSet.items.forEach(function (v) {
                        var t = {};
                        t.id = v.id;
                        t.securableSetId = id;
                        t.ids = v.ids;
                        t.type = _.find($scope.securableSetTypes, function (t) {
                            return t.id === v.typeId;
                        });
                        t.type_id = t.type.id;
                        result.push(t);
                    });
                }
            });
            $scope.restrictions = result;
            return result;
        });
        if (isEdit) {
            result = result.then(_processSecurableSetItems($injector, $scope, options));
        }
        return result;
    }

    function _saveChanges(restrictions, options, eId, relEntity) {
        var _k = options.keys;
        if (Object.prototype.hasOwnProperty.call(eId, 'id')) {
            eId = eId.id;
        }
        var authStatement = _.filter(options.entity.authStatements, function (item) {
            return item[_k.relEntityId] === eId;
        });
        if (authStatement.length > 0) {
            authStatement.forEach(function (item) {
                if (!item.tipSecurableSet) {
                    item.tipSecurableSet = {
                        items: []
                    };
                }
                updateSS(item, restrictions);
            });
        } else {
            // new authStatement
            authStatement = {
                'tipModuleId': options.moduleId,
                'tipSecurableSet': {
                    'items': []
                }
            };

            authStatement[_k.relEntityId] = eId;
            authStatement[_k.relEntity] = relEntity;
            authStatement[_k.entityId] = options.entity.id;
            updateSS(authStatement, restrictions);
            options.entity.authStatements.push(authStatement);
        }

        options.entity.authStatements.forEach(function (item) {
            if (item.tipSecurableSet) {
                if (item.tipSecurableSet.items.length === 0) {
                    // we can have authStatement without securableSet (or with empty securableSet.items),
                    // but we should not send empty tipSecurableSet
                    // so back-end will create only authStatment
                    delete item.tipSecurableSet;
                } else {
                    _.remove(item.tipSecurableSet.items, function (item) {
                        return item.ids.length === 0;
                    });

                    if (item.tipSecurableSet.items.length === 0) {
                        delete item.tipSecurableSet;
                    }
                }
            }
        });
        return options.entity;
    }

    function adjustDropDownWidth(e) {
        var listContainer = e.sender.list.closest(".k-list-container");
        var wrapper_w = e.sender.wrapper.width();
        if (wrapper_w < listContainer.width()) {
            listContainer.width(listContainer.width() + kendo.support.scrollbar());
        }
    }

    function init_getDataSources($scope, $injector, apiService, errorService, modalOptions, prSecurableTypes) {
        var errorHandler = $injector.get('tip.portal.components.common-error-handling.service');

        function filterAdded($scope, alreadyAddedRelEntities, response, messAllAdded, messNoEntities, module_name) {
            var startLength = response.value.length;
            var value = _.filter(response.value, function (item) {
                return alreadyAddedRelEntities.indexOf(item.id) === -1;
            }) || [];
            response.value = value;
            if (value.length === 0) {
                if (startLength > 0) {
                    $scope.showLoadingError(messAllAdded.replace('%module%', module_name));
                } else {
                    $scope.showLoadingError(messNoEntities.replace('%module%', module_name));
                }
            }
            return response;
        }

        var result = {};
        var alreadyAddedRelEntities = [];
        _.forEach(modalOptions.entity.authStatements, function (item) {
            if (item[modalOptions.keys.relEntityId]) {
                alreadyAddedRelEntities.push(item[modalOptions.keys.relEntityId]);
            }
        });

        var context = {
            filterAdded: function (response, messAllAdded, messNoEntities, module_name) {
                return filterAdded($scope, alreadyAddedRelEntities, response, messAllAdded, messNoEntities, module_name);
            },
            $scope: $scope,
            adjustDropDownWidth: adjustDropDownWidth,
            alreadyAddedRelEntities: alreadyAddedRelEntities,
            apiService: apiService,
            errorService: errorService
        };

        _.extend(result, modalOptions.initEntity(context, $injector, modalOptions));

        if (modalOptions.subMode === 'add') {
            var _change = result.entityOptions.change || _.noop;

            if (modalOptions.entityComponent.toLowerCase() === 'dropdown') {
                result.entityOptions.change = (function (_change) {
                    return function (e) {
                        // show tooltip on dropdown for long names
                        e.sender.wrapper.attr("title", $(e.sender.wrapper).parent().attr('title'));
                        return _change.call(this, e);
                    };
                })(_change);
            }
        }

        result.securableSetTypes = {
            transport: {
                read: function (options) {
                    prSecurableTypes.then(function (securableSetTypes) {
                        securableSetTypes.forEach(function(securableSetType) {
                            if(!securableSetType.attributes || !securableSetType.attributes.length) {
                                securableSetType.attributes = [
                                    {
                                        name: securableSetType.dataField,
                                        label: 'Name',
                                        searchable: true
                                    }
                                ];
                            }
                        });

                        options.success(securableSetTypes);
                    }).catch(function (e) {
                        var sanitizedRespond = errorHandler.sanitizeJSON(e);
                        options.error(sanitizedRespond);
                    });
                }
            },
            error: function (e) {
                $scope.errorLoading(e);
            }
        };
        return result;
    }

})();
