(function () {
    'use strict';

    function __query(arg) {
        return function (value) {
            var s = '';
            if (_.isArray(value)) {
                s = value.join(',');
            } else {
                s = value;
            }
            return value ? arg + '=' + s + '&' : '';
        }
    }

    var _select = __query('$select'),
        _expand = __query('$expand');

    function GroupService(httpService, $q) {
        return {
            getByModuleId: function (moduleId, select, expand, orderBy) {
                orderBy = orderBy || 'name';

                return httpService.get('groups?' + _select(select) + _expand(expand) + '$filter=moduleId+eq+' + moduleId + '&$orderby=' + orderBy);
            },
            getNonClientByModuleId: function (moduleId, select, expand, orderBy) {
                var moduleNonClientGroupsDeferred = $q.defer();

                orderBy = orderBy || 'name';

                return httpService.get('groups?' + _select(select) + _expand(expand) + '$filter=moduleId+eq+' + moduleId + '&$orderby=' + orderBy).then(function (results) {
                    var moduleGroups = results.value;
                    var moduleNonClientGroups = _.filter(moduleGroups, function (moduleGroup) {
                        return moduleGroup.clients.length === 0 && moduleGroup.moduleId !== null;
                    });
                    results.value = moduleNonClientGroups;
                    moduleNonClientGroupsDeferred.resolve(results);
                    return moduleNonClientGroupsDeferred.promise;
                });
            },
            getNonClientByModuleIdUrl: function (moduleId, select, expand, orderBy) {
                orderBy = orderBy || 'name';
                return {
                    urlParams: '?' + (select ? '&$select=' + select : '') + (expand ? '&$expand=' + expand : ''),
                    filter: {
                        logic: 'and', filters: [
                            {field: "moduleId", operator: "eq", value: moduleId}
                        ]
                    },
                    orderBy: orderBy
                };
            },
            getGlobalGroups: function (select, expand, orderBy) {

                orderBy = orderBy || 'name';

                return httpService.get('groups?' + _select(select) + _expand(expand) + '$filter=moduleId+eq+null&$orderby=' + orderBy);
            },
            getGlobalClientGroups: function (select, expand, orderBy) {

                var globalClientGroupsDeferred = $q.defer();
                orderBy = orderBy || 'name';

                return httpService.get('groups?' + _select(select) + _expand(expand) + '$filter=moduleId+eq+null&$orderby=' + orderBy).then(function (results) {
                    var globalGroups = results.value;
                    var globalClientGroups = _.filter(globalGroups, function (globalGroup) {
                        return globalGroup.clients.length > 0;
                    });
                    results.value = globalClientGroups;
                    globalClientGroupsDeferred.resolve(results);
                    return globalClientGroupsDeferred.promise;
                });
            },
            getGlobalClientGroupsUrl: function (select, expand, orderBy) {
                orderBy = orderBy || 'name';
                return {
                    urlParams: '?' + (select ? '&$select=' + select : '') + (expand ? '&$expand=' + expand : ''),
                    filter: {
                        logic: 'and', filters: [
                            {field: "moduleId", operator: "eq", value: null}]
                    },
                    orderBy: orderBy
                };
            },

            getByIds: function (ids, select, expand) {
                if (_.isString(ids)) {
                    ids = [ids];
                }
                ids = ids.map(function (id) {
                    return 'id eq ' + id
                });
                return httpService.get('groups?' + _select(select) + _expand(expand) + '$filter=' + ids.join(' or '));
            },

            isGlobalGroup: isGlobalGroup,
            isModularGroup: isModularGroup,

            isGlobalNonClientGroup: function (group) {
                return isGlobalGroup(group) && group.clients.length === 0;
            },

            isModularClientGroup: function (group) {
                return isModularGroup(group) && group.clients.length > 0;
            }
        };
    }

    function isGlobalGroup(group) {
        return !group.moduleId;
    }

    function isModularGroup(group) {
        return !!group.moduleId;
    }

    GroupService.$inject = ['tip.portal.components.aa.api.httpService', '$q'];

    angular.module('tip.portal.components.aa.api').factory('tip.portal.components.aa.api.group-service', GroupService);
})();
