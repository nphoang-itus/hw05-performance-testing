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

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [1.0, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "LOCKOUT 1 wrong password (expect 401)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 3 wrong password (expect 403)"], "isController": false}, {"data": [1.0, 500, 1500, "05 GET /api/products/:id (2)"], "isController": false}, {"data": [1.0, 500, 1500, "06 POST /api/cart"], "isController": false}, {"data": [1.0, 500, 1500, "07 POST /api/checkout"], "isController": false}, {"data": [1.0, 500, 1500, "03 GET /api/products/:id"], "isController": false}, {"data": [1.0, 500, 1500, "01 POST /api/login"], "isController": false}, {"data": [1.0, 500, 1500, "04 GET /api/products?search= (2)"], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 4 correct password while locked (expect 403)"], "isController": false}, {"data": [1.0, 500, 1500, "02 GET /api/products?search="], "isController": false}, {"data": [1.0, 500, 1500, "LOCKOUT 2 wrong password (expect 401, account locks)"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 16425, 0, 0.0, 1.2315372907153719, 0, 265, 1.0, 2.0, 3.0, 5.0, 45.85759993746056, 127.13284517441244, 11.26258968231921], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 1.4, 1, 2, 1.0, 2.0, 2.0, 2.0, 6.226650062266501, 1.9093438667496885, 1.4411289694894147], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 0.6, 0, 1, 1.0, 1.0, 1.0, 1.0, 6.226650062266501, 2.079603829389788, 1.4411289694894147], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 2332, 0, 0.0, 0.9519725557461391, 0, 202, 1.0, 1.0, 2.0, 4.670000000000073, 6.611251601782656, 3.4330352966274678, 1.0766157761062223], "isController": false}, {"data": ["06 POST /api/cart", 2312, 0, 0.0, 0.8702422145328713, 0, 163, 1.0, 2.0, 2.0, 3.0, 6.6073189203092175, 1.8970232056356542, 2.7178559212594484], "isController": false}, {"data": ["07 POST /api/checkout", 2295, 0, 0.0, 1.8727668845315881, 0, 53, 1.0, 3.0, 4.0, 8.0, 6.592535354086654, 2.024871784882268, 2.7343166510351287], "isController": false}, {"data": ["03 GET /api/products/:id", 2359, 0, 0.0, 1.1169987282746892, 0, 201, 1.0, 2.0, 2.0, 4.400000000000091, 6.633541141171541, 3.441778874814758, 1.080354377919222], "isController": false}, {"data": ["01 POST /api/login", 2386, 0, 0.0, 1.6047778709136622, 0, 265, 1.0, 2.0, 3.0, 6.0, 6.661808516281784, 4.193950136949584, 1.5288330091076359], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 2346, 0, 0.0, 1.150468883205458, 0, 137, 1.0, 2.0, 2.0, 5.0, 6.624255618334448, 56.64877604982874, 1.1431075296199664], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 0.8, 0, 1, 1.0, 1.0, 1.0, 1.0, 6.226650062266501, 2.079603829389788, 1.4289675435865503], "isController": false}, {"data": ["02 GET /api/products?search=", 2375, 0, 0.0, 1.059789473684211, 0, 126, 1.0, 2.0, 2.0, 5.0, 6.650630479769482, 56.45681382470058, 1.1483987119478927], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 0.8, 0, 1, 1.0, 1.0, 1.0, 1.0, 6.234413965087282, 1.911724594763092, 1.44292588840399], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 16425, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
