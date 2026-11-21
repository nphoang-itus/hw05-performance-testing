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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 16462, 0, 0.0, 1.0177378204349372, 0, 177, 1.0, 2.0, 3.0, 4.0, 45.99763054363376, 127.47535650992769, 11.30275153295165], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["LOCKOUT 1 wrong password (expect 401)", 5, 0, 0.0, 1.8, 1, 3, 2.0, 3.0, 3.0, 3.0, 6.242197253433208, 1.9141112671660423, 1.4447272940074904], "isController": false}, {"data": ["LOCKOUT 3 wrong password (expect 403)", 5, 0, 0.0, 0.8, 0, 2, 1.0, 2.0, 2.0, 2.0, 6.28140703517588, 2.097891802763819, 1.4538022141959799], "isController": false}, {"data": ["05 GET /api/products/:id (2)", 2338, 0, 0.0, 0.6552609067579124, 0, 28, 1.0, 1.0, 2.0, 2.0, 6.646520526604561, 3.4508236236116363, 1.0823493907829989], "isController": false}, {"data": ["06 POST /api/cart", 2322, 0, 0.0, 0.7812230835486643, 0, 103, 1.0, 2.0, 2.0, 3.0, 6.641990423176599, 1.906977719154219, 2.7322290955722925], "isController": false}, {"data": ["07 POST /api/checkout", 2305, 0, 0.0, 1.9344902386117127, 0, 126, 1.0, 4.0, 4.0, 5.0, 6.639092590139004, 2.0391852278029647, 2.7537219557744264], "isController": false}, {"data": ["03 GET /api/products/:id", 2365, 0, 0.0, 0.7581395348837209, 0, 177, 1.0, 2.0, 2.0, 3.0, 6.6594206163272665, 3.4554681384385133, 1.084572947934031], "isController": false}, {"data": ["01 POST /api/login", 2386, 0, 0.0, 1.0632858340318512, 0, 92, 1.0, 2.0, 3.0, 4.0, 6.666890200286122, 4.1971493176636265, 1.5299992158859756], "isController": false}, {"data": ["04 GET /api/products?search= (2)", 2349, 0, 0.0, 0.9625372498935721, 0, 105, 1.0, 2.0, 2.0, 3.0, 6.649926253478543, 56.87533761415848, 1.1475453272165712], "isController": false}, {"data": ["LOCKOUT 4 correct password while locked (expect 403)", 5, 0, 0.0, 1.0, 1, 1, 1.0, 1.0, 1.0, 1.0, 6.289308176100629, 2.1005306603773586, 1.4433470911949684], "isController": false}, {"data": ["02 GET /api/products?search=", 2377, 0, 0.0, 0.9827513672696703, 0, 73, 1.0, 2.0, 2.0, 3.0, 6.67046446300937, 56.70661854438932, 1.1518272787830401], "isController": false}, {"data": ["LOCKOUT 2 wrong password (expect 401, account locks)", 5, 0, 0.0, 0.8, 0, 1, 1.0, 1.0, 1.0, 1.0, 6.273525721455458, 1.9237178481806774, 1.4519781210790463], "isController": false}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 16462, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
