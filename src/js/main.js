let Loader = {};
let Exporter = {};

let SeatsBook;
let RosterBook;

let Roster = [];
let Seats = [];

let Previewer;

let RuleSet = {
    enable_01_exclusive: false,
    enable_01_uniform_distribution: false,
    exclusives: [],
    ranges: []
};

let RuleSetUI = {};
let Count = {};

const db_request = indexedDB.open("CacheDB", 1);
let cacheDB;

RuleSetUI.enable_01_exclusive = document.getElementById("enable_01_exclusive");
RuleSetUI.enable_01_uniform_distribution = document.getElementById("enable_01_uniform_distribution");
RuleSetUI.addRule = document.getElementById("ruleset-addrule");
RuleSetUI.ul = document.getElementById("ruleset-ul");

function updateRulesetCache() {
    try {
            const db_transaction = cacheDB.transaction([ "cache" ], "readwrite");
            const db_store = db_transaction.objectStore("cache");
            db_store.put({
                type: "ruleset",
                data: RuleSet
            });
    } catch (error) {
        console.error(error);
    }
}

RuleSetUI.enable_01_exclusive.onchange = () => {
    RuleSet.enable_01_exclusive = RuleSetUI.enable_01_exclusive.checked;
};

RuleSetUI.enable_01_uniform_distribution.onchange = () => {
    RuleSet.enable_01_uniform_distribution = RuleSetUI.enable_01_uniform_distribution.checked;
};

RuleSetUI.addRule.onclick = () => {
    RuleSetUI.toExclusive(RuleSetUI.add(), 1);
    RuleSetUI.update();
};

RuleSetUI.ul.onchange = () => {
    RuleSetUI.update();
};

RuleSetUI.toExclusive = function(rule_ui, distance) {
        if (rule_ui.children.length > 3) {
            Array.from( rule_ui.getElementsByClassName("ruleset-extra-range-child") ).forEach((child) => {
                rule_ui.removeChild(child);
            });
        }
        var distance_ui_container = document.createElement("div");
        var distance_ui_t = document.createElement("span");
        distance_ui_t.textContent = "距离²:";
        var distance_ui_i = document.createElement("input");
        distance_ui_i.type = "text";
        distance_ui_i.value = distance;
        distance_ui_container.appendChild(distance_ui_t);
        distance_ui_container.appendChild(distance_ui_i);
        distance_ui_container.classList.add("ruleset-extra-exclusive-child");
        rule_ui.classList.add("ruleset-extra-exclusive");
        rule_ui.insertBefore(distance_ui_container, rule_ui.children[rule_ui.children.length - 1]);
};

RuleSetUI.toRange = function(rule_ui, direction, type, range) {
        if (rule_ui.children.length > 3) {
            Array.from( rule_ui.getElementsByClassName("ruleset-extra-exclusive-child") ).forEach((child) => {
                rule_ui.removeChild(child);
            });
        }

        var direction_ui_container = document.createElement("div");
        var direction_ui_t = document.createElement("span");
        direction_ui_t.textContent = "方向:";
        var direction_ui_i = document.createElement("select");
        var direction_ui_i_op_x = document.createElement("option");
        var direction_ui_i_op_y = document.createElement("option");
        direction_ui_i_op_x.textContent = "x";
        direction_ui_i_op_y.textContent = "y";
        direction_ui_i.appendChild(direction_ui_i_op_x);
        direction_ui_i.appendChild(direction_ui_i_op_y);

        direction_ui_i.value = direction;
        direction_ui_container.appendChild(direction_ui_t);
        direction_ui_container.appendChild(direction_ui_i);
        direction_ui_container.classList.add("ruleset-extra-range-child");
        rule_ui.insertBefore(direction_ui_container, rule_ui.children[rule_ui.children.length - 1]);

        var type_ui_container = document.createElement("div");
        var type_ui_t = document.createElement("span");
        type_ui_t.textContent = "运算:";
        var type_ui_i = document.createElement("select");
        var type_ui_i_op_g = document.createElement("option");
        var type_ui_i_op_e = document.createElement("option");
        var type_ui_i_op_l = document.createElement("option");
        type_ui_i_op_g.textContent = ">";
        type_ui_i_op_e.textContent = "=";
        type_ui_i_op_l.textContent = "<";
        type_ui_i.appendChild(type_ui_i_op_g);
        type_ui_i.appendChild(type_ui_i_op_e);
        type_ui_i.appendChild(type_ui_i_op_l);

        type_ui_i.value = type;
        type_ui_container.appendChild(type_ui_t);
        type_ui_container.appendChild(type_ui_i);
        type_ui_container.classList.add("ruleset-extra-range-child");
        rule_ui.insertBefore(type_ui_container, rule_ui.children[rule_ui.children.length - 1]);

        var range_ui_container = document.createElement("div");
        var range_ui_t = document.createElement("span");
        range_ui_t.textContent = "数值:";
        var range_ui_i = document.createElement("input");
        range_ui_i.type = "text";
        range_ui_i.value = range;
        range_ui_container.appendChild(range_ui_t);
        range_ui_container.appendChild(range_ui_i);
        range_ui_container.classList.add("ruleset-extra-range-child");
        rule_ui.classList.add("ruleset-extra-range");
        rule_ui.insertBefore(range_ui_container, rule_ui.children[rule_ui.children.length - 1]);
};

RuleSetUI.update = function () {
    var exclusive_rules = document.getElementsByClassName("ruleset-extra-exclusive");
    var range_rules = document.getElementsByClassName("ruleset-extra-range");

    if (exclusive_rules.length > 0) {
        Array.from( exclusive_rules ).forEach((rule) => {
            if (rule.children[0].children[1].value === "坐标范围") {
                rule.classList.remove("ruleset-extra-exclusive");
                rule.classList.add("ruleset-extra-range");
                RuleSetUI.toRange(rule, "x", "=", 1);
            }
            return;
        });
    }

    if (range_rules.length > 0) {
        Array.from( range_rules ).forEach((rule) => {
            if (rule.children[0].children[1].value === "互斥") {
                rule.classList.remove("ruleset-extra-range");
                rule.classList.add("ruleset-extra-exclusive");
                RuleSetUI.toExclusive(rule, 1);
                return;
            }
        });
    }

    exclusive_rules = document.getElementsByClassName("ruleset-extra-exclusive");
    range_rules = document.getElementsByClassName("ruleset-extra-range");

    function push_targets(targets, rule) {
            var lis = rule.children[1].getElementsByTagName("li");
            Array.from( lis ).forEach((li) => {
                if (li.classList.contains("ruleset-targets-add")) {
                    return;
                }
                targets.push(li.children[0].value);
            });
    }

    RuleSet.exclusives.splice(0, RuleSet.exclusives.length);
    if (exclusive_rules.length > 0) {
        Array.from( exclusive_rules ).forEach((rule) => {
            var targets = [];
            push_targets(targets, rule);
            var distance = parseInt( rule.children[2].children[1].value );
            RuleSet.exclusives.push({ targets: targets, distance: distance});
        });
    }

    RuleSet.ranges.splice(0, RuleSet.ranges.length);
    if (range_rules.length > 0) {
        RuleSet.ranges.splice(0, RuleSet.ranges.length);
        Array.from(range_rules).forEach((rule) => {
            var targets = [];
            push_targets(targets, rule);
            var direction = rule.children[2].children[1].value;
            var type = rule.children[3].children[1].value;
            var range = parseInt( rule.children[4].children[1].value );
            RuleSet.ranges.push( { targets: targets, direction: direction, type: type, range: range } );
        });
    }

    updateRulesetCache();

};


RuleSetUI.add = function () {
        var rule = document.createElement("li");

        var type_container = document.createElement("div");
        var type_t = document.createElement("span");
        type_t.textContent = "类型:";
        var type_s = document.createElement("select");
        var type_o_range = document.createElement("option");
        type_o_range.textContent = "坐标范围";
        var type_o_exclusive = document.createElement("option");
        type_o_exclusive.textContent = "互斥";
        type_s.appendChild(type_o_exclusive);
        type_s.appendChild(type_o_range);
        type_container.appendChild(type_t);
        type_container.appendChild(type_s);
        rule.appendChild(type_container);
        var del = document.createElement("button");
        del.classList.add("ruleset-del-button");
        del.textContent = "删除";
        del.onclick = (event) => {
            console.log(event.target.parentElement);
            RuleSetUI.ul.removeChild(event.target.parentElement);
            RuleSetUI.update();
        };

        var targets = document.createElement("ul");
        targets.classList.add("targets-ul");
        var tar_add = document.createElement("li");
        tar_add.classList.add("ruleset-targets-add");
        tar_add.textContent = "添加";
        tar_add.onclick = (event) => {
            var new_target_container = document.createElement("li");
            var new_target_i = document.createElement("select");
            Roster.forEach((student) => {
                var option = document.createElement("option");
                option.textContent = student.name;
                new_target_i.appendChild(option);
            });
            var new_target_del = document.createElement("button");
            new_target_del.textContent = "X";
            new_target_del.classList.add("target-del-button");
            new_target_del.onclick = (event) => {
                event.target.parentElement.parentElement.removeChild(event.target.parentElement);
                RuleSetUI.update();
            };
            new_target_container.appendChild(new_target_i);
            new_target_container.appendChild(new_target_del);
            event.target.parentElement.insertBefore(new_target_container, event.target);
            RuleSetUI.update();
        };
        targets.appendChild(tar_add);
        rule.appendChild(targets);
        rule.appendChild(del);
        rule.classList.add("ruleset-extra");

        RuleSetUI.ul.insertBefore(rule, RuleSetUI.addRule);
        console.log(rule);
        return rule;
};

RuleSetUI.loadPrevious = function () {

    function init_target(rule_ui, target) {
        var new_target_container = document.createElement("li");
        var new_target_i = document.createElement("select");
        Roster.forEach((student) => {
            var option = document.createElement("option");
            option.textContent = student.name;
            new_target_i.appendChild(option);
        });
        new_target_i.value = target;
        var new_target_del = document.createElement("button");
        new_target_del.textContent = "X";
        new_target_del.onclick = (event) => {
            event.target.parentElement.parentElement.removeChild(event.target.parentElement);
        };
        new_target_del.classList.add("target-del-button");
        new_target_container.appendChild(new_target_i);
        new_target_container.appendChild(new_target_del);
        rule_ui.children[1].insertBefore(new_target_container, rule_ui.children[1].lastChild);
    }

    RuleSet.exclusives.forEach((rule) => {
            var rule_ui = RuleSetUI.add();
            rule.targets.forEach((target) => {
                init_target(rule_ui, target);
            });
            RuleSetUI.toExclusive(rule_ui, rule.distance);
    });

    RuleSet.ranges.forEach((rule) => {
        var rule_ui = RuleSetUI.add();
        rule_ui.children[0].children[1].value = "坐标范围";
        rule.targets.forEach((target) => {
            init_target(rule_ui, target);
        });

        RuleSetUI.toRange(rule_ui, rule.direction, rule.type, rule.range);
    });

    RuleSetUI.update();
};

Loader.template_file = document.getElementById("file.template");
Loader.roster_file = document.getElementById("file.roster");

document.getElementById("button.allocate").addEventListener("click", () => {
        allocate();
});

function getSuggestedFileName() {
    const date = new Date();
    const year = date.getFullYear().toString();
    const month = ( date.getMonth() + 1 ).toString();
    const day = date.getDate().toString();

    return "座位表_" + year + "-" + month + "-" + day + ".xlsx";
}

document.getElementById("button.save").addEventListener("click", async () => {
    if ("showSaveFilePicker" in window) {
        const handle = await showSaveFilePicker({
            suggestedName: getSuggestedFileName(),
            types: [
                {
                    description: "Excel表格",
                    accept: {
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [ ".xlsx" ]
                    }
                }
            ]
        });
        const writable = await handle.createWritable();
        Exporter.export(writable);
    } else {
        Exporter.exportBlob();
    }
})

db_request.onupgradeneeded = (event) => {
        cacheDB = event.target.result;

        cacheDB.onerror = () => {
            console.warn("Error loading database.");
        };

        if (!cacheDB.objectStoreNames.contains("cache")) {
            cacheDB.createObjectStore("cache", { keyPath: "type" });
        }

};

db_request.onerror = (error) => {
        console.warn("Unable to open cache db");
        console.warn(error.target);
};

db_request.onsuccess = () => {
        cacheDB = db_request.result;
        if (cacheDB.objectStoreNames.contains('cache')) {
            const db_transaction = cacheDB.transaction([ "cache" ], "readonly");
            const db_store = db_transaction.objectStore("cache");

            const template_request = db_store.get("template");
            const roster_request = db_store.get("roster");
            const ruleset_request = db_store.get("ruleset");

            template_request.onerror = (error) => {
                console.warn(error.target);
            };

            roster_request.onerror = (error) => {
                console.warn(error.target);
            };

            template_request.onsuccess = () => {
                if (template_request.result == null) {
                    return;
                }

                const buffer = template_request.result.data;

                if (buffer == null) {
                    return;
                }
                Loader.loadTemplate(buffer);
            };

            roster_request.onsuccess = () => {
                if (roster_request.result == null) {
                    return;
                }

                const buffer = roster_request.result.data;
                if (buffer == null) {
                    return;
                }

                Loader.loadRoster(buffer);
            };

            ruleset_request.onsuccess = () => {
                if (ruleset_request.result == null) {
                    return;
                }

                const ruleset = ruleset_request.result.data;
                if (ruleset == null) {
                    return;
                }

                RuleSet = ruleset;
                RuleSetUI.enable_01_exclusive.checked = RuleSet.enable_01_exclusive;
                RuleSetUI.enable_01_uniform_distribution.checked = RuleSet.enable_01_uniform_distribution;
            };

        }
};


class Student {
    constructor(name, gender) {
        this.name = name;
        this.gender = gender;
    }
}

class Seat {
    constructor(x,y) {
        this.x = x;
        this.y = y;
        this.student;
    }
}



Loader.template_file.addEventListener("change", async (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        try {
            const buffer = await file.arrayBuffer();

            const db_transaction = cacheDB.transaction([ "cache" ], "readwrite");
            const db_store = db_transaction.objectStore("cache");
            db_store.put({
                type: "template",
                data: buffer
            });

            Loader.loadTemplate(buffer);
        } catch (error) {
            console.error(error);
        }
});

Loader.roster_file.addEventListener("change", async (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        try {
            const buffer = await file.arrayBuffer();

            const db_transaction = cacheDB.transaction([ "cache" ], "readwrite");
            const db_store = db_transaction.objectStore("cache");
            db_store.put({
                type: "roster",
                data: buffer
            });

            Loader.loadRoster(buffer);
        } catch (error) {
            console.error(error);
        }
});

Loader.loadTemplate = async function(buffer) {
        SeatsBook = new ExcelJS.Workbook();
        await SeatsBook.xlsx.load(buffer);
        var sheet = SeatsBook.getWorksheet(1);
        Seats.splice(0, Seats.length);
        sheet.eachRow((row, rowNumber) => {
            row.eachCell((cell, colNumber) => {
                if (!( cell.value === null )) {
                    if (cell.value.startsWith("%seat%")) {
                        Seats.push(new Seat(colNumber, rowNumber));
                    }
                }

            })
        })

    if (Previewer == null) {
        Previewer = new ExcelViewer("#seats-preview", buffer, { theme: "light", lang: "zh_cn" });
    } else {
        Previewer.buffer = buffer;
        Previewer.render();
    }
}

Loader.loadRoster = async function(buffer) {
        Roster.splice(0, Roster.length);
        RosterBook = new ExcelJS.Workbook();
        await RosterBook.xlsx.load(buffer);
        var sheet = RosterBook.getWorksheet(1);

        var header = sheet.getRow(1);
        header.eachCell((hcell, colNumber) => {
            if (hcell.value === "姓名") {
                sheet.getColumn(colNumber).eachCell((ncell, rowNumber) => {
                    if (!(ncell === null)) {
                        sheet.getRow(rowNumber).eachCell((gcell) => {

                            if (gcell.value === "男") {
                                Roster.push(new Student(ncell.value, 1))
                            }

                            if (gcell.value === "女") {
                                Roster.push(new Student(ncell.value, 0))
                            }

                        })
                    }
                })
            }
        });

        Count.total = Roster.length;
        Count.count_1 = 0;

        ul = document.getElementById("ul.roster");
        Roster.forEach((student) => {
            Count.count_1 += student.gender;
            const li = document.createElement("li");
            li.textContent = student.name;
            if (student.gender == 1) {
                li.classList.add("boy");
            } else {
                li.classList.add("girl");
            }
            ul.appendChild(li);
        });

        Count.count_0 = Count.total - Count.count_1;
        Count.ui = document.getElementById("number");
        Count.ui.textContent = "人数: " + Count.total + " (男:" + Count.count_1 + " | " + "女:" + Count.count_0 + ")";

        RuleSetUI.loadPrevious();
}

async function allocate() {

        var results = [];
        var global_1Density;
        if (RuleSet.enable_01_uniform_distribution) {
            var count_1 = 0;
            Roster.forEach((student) => {
                count_1 += student.gender;
            });
            global_1Density = count_1 / Roster.length;
        }

        for (let i = 0; i < 1500; i++) {

            var clonedRoster = structuredClone(Roster);
            for (let i = clonedRoster.length - 1; i > 0; i--) {
                const index = Math.floor(Math.random() * (i + 1));
                [clonedRoster[i], clonedRoster[index]] = [clonedRoster[index], clonedRoster[i]];
            }

            var draft = structuredClone(Seats);
            for (let i = draft.length - 1; i > 0; i--) {
                const index = Math.floor(Math.random() * (i + 1));
                [draft[i], draft[index]] = [draft[index], draft[i]];
            }

            var error_counter = 0;
            var filled = [];
            draft.forEach((seat) => {
                clonedRoster.forEach((student) => {
                    if (student == null) {
                        return;
                    }

                    if (!(seat.student == null)) {
                        return;
                    }

                    var flag = true;

                    if (RuleSet.enable_01_exclusive && filled.length > 0) {
                        filled.forEach((filledSeat) => {
                            if (filledSeat.y != seat.y) {
                                return;
                            }
                            if ((Math.abs(filledSeat.x - seat.x) != 1)) {
                                return;
                            }
                            if (filledSeat.student.gender == student.gender) {
                                return;
                            }
                            flag = false;
                        });

                    }

                    if (RuleSet.enable_01_uniform_distribution && filled.length > 0) {
                            var r1density;
                            var r1 = 0;
                            var total = 0;
                            filled.forEach((dseat) => {
                                    var dists = ( (dseat.x - seat.x) ** 2 ) + ((dseat.y - seat.y) ** 2);
                                    if (dists > 5) {
                                        return;
                                    }
                                    // r1 += ( dseat.student.gender * (1 / ( dists ** 0.7 )) * 5 );
                                    total++;
                                    r1 += dseat.student.gender;
                            });

                                r1density = r1 / total;
                                if ((Math.abs(global_1Density - r1density) > 0.2 )) {
                                    if ((global_1Density > r1density) && student.gender == 0) {
                                        flag = false;
                                    }

                                    if ((global_1Density < r1density) && student.gender == 1) {
                                        flag = false;
                                    }
                                }
                    }

                    if (( RuleSet.exclusives.length > 0 ) && ( filled.length > 0 ) ) {
                        RuleSet.exclusives.forEach(( exrule ) => {
                            if (!exrule.targets.includes(student.name)) {
                                return;
                            }
                            filled.forEach((eseat) => {
                                exrule.targets.forEach((target) => {
                                    if (!( eseat.student.name === target )) {
                                        return;
                                    }
                                    var dists = ( (seat.x - eseat.x) ** 2 ) + ( (seat.y - eseat.y) ** 2 );
                                    if (dists > exrule.distance) {
                                        return;
                                    }
                                    flag = false;
                                });
                            });
                        });
                    }

                    if ( ( RuleSet.ranges.length > 0 ) ) {
                        RuleSet.ranges.forEach((rarule) => {
                                if (!rarule.targets.includes(student.name)) {
                                    return;
                                }

                                if (rarule.direction === "x") {
                                    if (( rarule.type === "=" ) && (seat.x != rarule.range)) {
                                        flag = false;
                                    }
                                    if (( rarule.type === "<" ) && (seat.x >= rarule.range)) {
                                        flag = false;
                                    }
                                    if (( rarule.type === ">" ) && (seat.x <= rarule.range)) {
                                        flag = false;
                                    }
                                    return;
                                }

                                if (rarule.direction === "y") {
                                    if (( rarule.type === "=" ) && (seat.y != rarule.range)) {
                                        flag = false;
                                    }
                                    if (( rarule.type === "<" ) && (seat.y >= rarule.range)) {
                                        flag = false;
                                    }
                                    if (( rarule.type === ">" ) && (seat.y <= rarule.range)) {
                                        flag = false;
                                    }
                                    return;
                                }


                        });
                    }


                    if (!flag) {
                        if (( clonedRoster.indexOf(student) == clonedRoster.length - 1 )) {
                            error_counter++;
                            flag = true;
                        } else {
                            return;
                        }
                    }

                    seat.student = student;
                    clonedRoster.splice(clonedRoster.indexOf(student), 1);
                });

                if (seat.student == null) {
                    return;
                }
                filled.push(seat);
            });

            results.push({ error_counter: error_counter, result: draft });

            if (error_counter == 0) {
                break;
            }
        }

        var fresult;
        var j = 100;
        results.forEach((result) => {
            if (result.error_counter > j) {
                return;
            }
            fresult = result.result;
            j = result.error_counter;
        });

        console.log("tries: " + results.length);
        console.log("min:" + j);

        var sheet = SeatsBook.getWorksheet(1);
        fresult.forEach((seat) => {
            if (seat.student == null) {
                return;
            }
            var cell = sheet.getCell(seat.y, seat.x);
            cell.value = seat.student.name;
        });

        const buffer = await SeatsBook.xlsx.writeBuffer();

        Previewer.buffer = buffer;
        Previewer.render();
}

Exporter.export = async function(writable) {
        const result = new ExcelJS.Workbook();
        await result.xlsx.load(Previewer.buffer);
        await result.xlsx.write(writable);
        writable.close();
};

Exporter.exportBlob = function() {
        const buffer = Previewer.buffer;
        const blob = new Blob([buffer], {type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = getSuggestedFileName();
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 500);
}


