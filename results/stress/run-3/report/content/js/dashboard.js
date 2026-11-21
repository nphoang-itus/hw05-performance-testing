/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 99.06025106668824, "KoPercent": 0.9397489333117652};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9723763400058355, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [0.9784263688581438, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 02 GET /api/products?search="], "isController": false}, {"data": [0.9316126133582416, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 04 GET /api/products?search= (2)"], "isController": false}, {"data": [0.9780588910487169, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 07 POST /api/checkout"], "isController": false}, {"data": [0.9790994446031067, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 03 GET /api/products/:id"], "isController": false}, {"data": [0.9904714365539504, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [0.9723072678402962, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 01 POST /api/login"], "isController": false}, {"data": [0.9787476920891919, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "CANARY 06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 3968826, 37297, 0.9397489333117652, 64.31240371837718, 0, 5608, 65.0, 1156.0, 1467.9500000000007, 1861.0, 4899.900121113952, 13525.18407477498, 1196.4400787738384], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 7.4, 1, 26, 2.0, 26.0, 26.0, 26.0, 6.053268765133172, 1.8561781174334142, 1.4010006809927362], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 3.6, 1, 11, 2.0, 11.0, 11.0, 11.0, 5.889281507656066, 1.966928003533569, 1.3630465989399294], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 562330, 1816, 0.32294204470684473, 66.40298934789135, 0, 5580, 68.0, 854.9000000000015, 1142.0, 1503.0, 781.846772881667, 410.6548130634475, 126.91072686111455], "isController": false}, {"data": ["CANARY 02 GET /api/products?search=", 129, 0, 0.0, 1.2248062015503873, 0, 2, 1.0, 2.0, 2.0, 2.0, 1.5074319902776478, 12.244164726383566, 0.2602310373235487], "isController": false}, {"data": ["01 POST /api/login", 592039, 27759, 4.688711385567505, 75.5049684226888, 0, 5608, 65.0, 1040.0, 1410.9500000000007, 2942.9400000000096, 821.928210966188, 585.6859003087234, 179.78196953026844], "isController": false}, {"data": ["CANARY 04 GET /api/products?search= (2)", 123, 0, 0.0, 1.2195121951219512, 0, 3, 1.0, 2.0, 2.0, 3.0, 1.5423584290515122, 13.166253973453879, 0.26601127536113756], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 562802, 1484, 0.2636806550083333, 68.25894541952518, 0, 5606, 68.0, 895.0, 1208.0, 1508.0, 782.2539619882634, 6681.216207116829, 134.64556051301182], "isController": false}, {"data": ["CANARY 07 POST /api/checkout", 121, 0, 0.0, 2.2809917355371896, 1, 4, 2.0, 4.0, 4.0, 4.0, 1.5574519571121495, 0.4821408890669447, 0.645586361354597], "isController": false}, {"data": ["02 GET /api/products?search=", 563741, 611, 0.10838310500744136, 68.59503743740503, 0, 5605, 69.0, 920.0, 1206.0, 1508.0, 782.9790484656144, 6652.476685493476, 135.05813869584165], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 4.6, 1, 16, 2.0, 16.0, 16.0, 16.0, 5.952380952380952, 1.8252418154761905, 1.3776506696428572], "isController": false}, {"data": ["CANARY 03 GET /api/products/:id", 128, 0, 0.0, 0.9218749999999997, 0, 2, 1.0, 2.0, 2.0, 2.0, 1.5117693606869103, 0.78293164041739, 0.24608696807568295], "isController": false}, {"data": ["06 POST /api/cart", 561942, 2178, 0.3875844838079375, 25.638823935566393, 0, 5185, 24.0, 317.0, 531.0, 778.9700000000048, 781.4887645918456, 230.73905235663347, 320.30471809524437], "isController": false}, {"data": ["07 POST /api/checkout", 561790, 2361, 0.42026379964043503, 76.8294398262694, 0, 5601, 72.0, 1001.0, 1337.0, 1630.0, 781.3784384114564, 248.57661553354578, 322.82701875626765], "isController": false}, {"data": ["CANARY 01 POST /api/login", 136, 0, 0.0, 1.588235294117647, 0, 18, 1.0, 2.0, 3.0, 15.409999999999968, 1.5471599376585554, 0.9730185545430758, 0.3550611185056255], "isController": false}, {"data": ["03 GET /api/products/:id", 563280, 1088, 0.19315438147990344, 68.4305602897318, 0, 5591, 69.0, 893.0, 1174.9000000000015, 1506.0, 782.6703163862219, 408.8611122931401, 127.22041537632522], "isController": false}, {"data": ["CANARY 05 GET /api/products/:id (2)", 123, 0, 0.0, 0.934959349593496, 0, 2, 1.0, 2.0, 2.0, 2.0, 1.5212605436960447, 0.7888567858423826, 0.2476734685358795], "isController": false}, {"data": ["CANARY 06 POST /api/cart", 122, 0, 0.0, 0.9918032786885248, 0, 2, 1.0, 2.0, 2.0, 2.0, 1.5385585471971752, 0.44173458288668893, 0.6332538897471467], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 2.8, 0, 11, 1.0, 11.0, 11.0, 11.0, 5.820721769499419, 1.9440301222351573, 1.3358101717112922], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 25489, 68.34061720781833, 0.6422302212291494], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 7616, 20.41987291203046, 0.19189553787442432], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 205, 0.5496420623642653, 0.00516525541810097], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 3987, 10.689867817786954, 0.10045791879009057], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 3968826, 37297, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 25489, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 7616, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 3987, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 205, "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 562330, 1816, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1284, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 341, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 176, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 15, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["01 POST /api/login", 592039, 27759, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 18700, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 5872, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 3046, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 141, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 562802, 1484, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1068, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 266, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 136, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 14, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["02 GET /api/products?search=", 563741, 611, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 462, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 93, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 50, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 6, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["06 POST /api/cart", 561942, 2178, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1510, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 442, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 216, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 10, "", ""], "isController": false}, {"data": ["07 POST /api/checkout", 561790, 2361, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 1647, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 422, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 278, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 14, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["03 GET /api/products/:id", 563280, 1088, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer (connect failed)", 818, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset", 180, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Broken pipe", 85, "Non HTTP response code: java.net.SocketException/Non HTTP response message: Connection reset by peer", 5, "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
