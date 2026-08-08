// 课程数据存储键
const STORAGE_KEY = 'campus_courses';

// 星期数组
const WEEKDAYS = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

// 节次时间映射
const PERIOD_TIMES = {
    '1': '08:00',
    '2': '09:00',
    '3': '10:00',
    '4': '11:00',
    '5': '14:00',
    '6': '15:00',
    '7': '16:00',
    '8': '17:00'
};

// 当前编辑的课程ID
let editingCourseId = null;

// 当前日视图显示的日期
let currentDay = new Date();

// DOM元素
const modal = document.getElementById('modal');
const addBtn = document.getElementById('addBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const courseForm = document.getElementById('courseForm');
const courseName = document.getElementById('courseName');
const teacher = document.getElementById('teacher');
const weekday = document.getElementById('weekday');
const period = document.getElementById('period');
const classroom = document.getElementById('classroom');
const color = document.getElementById('color');
const totalCourses = document.getElementById('totalCourses');
const todayCourses = document.getElementById('todayCourses');
const nextClass = document.getElementById('nextClass');
const currentHour = document.getElementById('currentHour');
const currentMinute = document.getElementById('currentMinute');
const currentDate = document.getElementById('currentDate');
const currentWeekday = document.getElementById('currentWeekday');
const viewTabs = document.querySelectorAll('.tab-btn');
const weekView = document.getElementById('weekView');
const dayView = document.getElementById('dayView');
const listView = document.getElementById('listView');
const dayTitle = document.getElementById('dayTitle');
const prevDay = document.getElementById('prevDay');
const nextDay = document.getElementById('nextDay');
const daySchedule = document.getElementById('daySchedule');
const courseList = document.getElementById('courseList');
const filterWeekday = document.getElementById('filterWeekday');
const clearAllBtn = document.getElementById('clearAllBtn');
const emptyState = document.getElementById('emptyState');
const colorPresets = document.querySelectorAll('.color-preset');
const deleteBtn = document.getElementById('deleteBtn');

// 获取所有课程
function getCourses() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

// 保存课程
function saveCourses(courses) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    } catch (e) {
        showToast('存储失败，请检查浏览器存储设置');
    }
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 显示提示消息
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// 验证表单
function validateForm() {
    if (!courseName.value.trim()) {
        showToast('请输入课程名称');
        courseName.focus();
        return false;
    }
    if (!weekday.value) {
        showToast('请选择星期');
        weekday.focus();
        return false;
    }
    if (!period.value) {
        showToast('请选择节次');
        period.focus();
        return false;
    }
    return true;
}

// 添加/编辑课程
function handleSubmit(e) {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    const courses = getCourses();
    const courseData = {
        id: editingCourseId || generateId(),
        name: courseName.value.trim(),
        teacher: teacher.value.trim(),
        weekday: parseInt(weekday.value),
        period: parseInt(period.value),
        classroom: classroom.value.trim(),
        color: color.value
    };
    
    if (editingCourseId) {
        // 编辑模式
        const index = courses.findIndex(c => c.id === editingCourseId);
        if (index !== -1) {
            courses[index] = courseData;
        }
        showToast('课程已更新');
    } else {
        // 添加模式
        // 检查是否重复
        const exists = courses.some(c => c.weekday === courseData.weekday && c.period === courseData.period);
        if (exists) {
            showToast('该时间段已有课程');
            return;
        }
        courses.push(courseData);
        showToast('课程已添加');
    }
    
    saveCourses(courses);
    closeModalHandler();
    updateAllViews();
}

// 打开弹窗
function openModal(course = null) {
    if (course) {
        // 编辑模式
        editingCourseId = course.id;
        courseName.value = course.name;
        teacher.value = course.teacher;
        weekday.value = course.weekday;
        period.value = course.period;
        classroom.value = course.classroom;
        color.value = course.color;
        document.querySelector('.modal-header h2').textContent = '编辑课程';
        deleteBtn.style.display = '';
    } else {
        // 添加模式
        editingCourseId = null;
        courseForm.reset();
        color.value = '#667eea';
        document.querySelector('.modal-header h2').textContent = '添加课程';
        deleteBtn.style.display = 'none';
    }
    modal.classList.add('show');
}

// 关闭弹窗
function closeModalHandler() {
    modal.classList.remove('show');
    editingCourseId = null;
    courseForm.reset();
}

// 删除课程
function deleteCourse(id) {
    if (!confirm('确定要删除这门课程吗？')) return;

    const courses = getCourses();
    const filtered = courses.filter(c => c.id !== id);
    saveCourses(filtered);
    showToast('课程已删除');
    updateAllViews();
}

// 弹窗内删除当前编辑的课程
function handleDelete() {
    if (!editingCourseId) return;
    if (!confirm('确定要删除这门课程吗？')) return;
    const courses = getCourses();
    const filtered = courses.filter(c => c.id !== editingCourseId);
    saveCourses(filtered);
    showToast('课程已删除');
    closeModalHandler();
    updateAllViews();
}

// 更新统计数据
function updateStats() {
    const courses = getCourses();
    const today = new Date().getDay() || 7; // 周日返回7
    
    // 总课程数
    totalCourses.textContent = courses.length;
    
    // 今日课程数
    const todayCount = courses.filter(c => c.weekday === today).length;
    todayCourses.textContent = todayCount;
    
    // 下一节课
    updateNextClass(courses, today);
}

// 更新下一节课信息
function updateNextClass(courses, today) {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    
    // 获取今日课程并按节次排序
    let todayCourses = courses
        .filter(c => c.weekday === today)
        .sort((a, b) => a.period - b.period);
    
    // 查找下一节课
    let next = null;
    for (const course of todayCourses) {
        const [hour, minute] = PERIOD_TIMES[course.period].split(':').map(Number);
        if (hour > currentHour || (hour === currentHour && minute > currentMinute)) {
            next = course;
            break;
        }
    }
    
    // 如果今天没有课了，找明天的第一节课
    if (!next) {
        let nextDay = today + 1;
        if (nextDay > 7) nextDay = 1;
        
        while (nextDay !== today) {
            const dayCourses = courses
                .filter(c => c.weekday === nextDay)
                .sort((a, b) => a.period - b.period);
            if (dayCourses.length > 0) {
                next = dayCourses[0];
                next.isTomorrow = true;
                break;
            }
            nextDay++;
            if (nextDay > 7) nextDay = 1;
        }
    }
    
    if (next) {
        const dayText = next.isTomorrow ? WEEKDAYS[next.weekday] : '今天';
        nextClass.textContent = `${dayText} ${PERIOD_TIMES[next.period]} ${next.name}`;
    } else {
        nextClass.textContent = '暂无课程';
    }
}

// 更新当前时间显示
function updateTime() {
    const now = new Date();
    
    // 时间
    currentHour.textContent = String(now.getHours()).padStart(2, '0');
    currentMinute.textContent = String(now.getMinutes()).padStart(2, '0');
    
    // 日期
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    
    currentDate.textContent = `${year}年${month}月${day}日`;
    currentWeekday.textContent = weekdays[now.getDay()];
}

// 更新周视图
function updateWeekView() {
    const courses = getCourses();
    const table = document.querySelector('.schedule-table');
    
    // 清空所有单元格
    const cells = table.querySelectorAll('tbody td:not(.time-cell)');
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.style.backgroundColor = 'transparent';
    });
    
    // 填充课程
    courses.forEach(course => {
        // 计算单元格位置: 星期-1是列索引(0-6), 节次-1是行索引(0-7)
        const rowIndex = course.period - 1;
        const colIndex = course.weekday - 1;
        const cell = table.querySelector(`tbody tr:nth-child(${rowIndex + 1}) td:nth-child(${colIndex + 2})`);
        
        if (cell) {
            const card = document.createElement('div');
            card.className = 'course-card';
            card.style.backgroundColor = course.color;
            card.style.color = getContrastColor(course.color);
            card.onclick = () => openModal(course);
            
            card.innerHTML = `
                <div class="course-name">${course.name}</div>
                ${course.classroom ? `<div class="course-info">${course.classroom}</div>` : ''}
            `;
            
            cell.appendChild(card);
        }
    });
}

// 更新日视图
function updateDayView() {
    const courses = getCourses();
    const dayOfWeek = currentDay.getDay() || 7; // 周日返回7
    
    // 更新标题
    const year = currentDay.getFullYear();
    const month = currentDay.getMonth() + 1;
    const day = currentDay.getDate();
    dayTitle.textContent = `${year}年${month}月${day}日 ${WEEKDAYS[dayOfWeek]}`;
    
    // 获取当天课程
    const dayCourses = courses
        .filter(c => c.weekday === dayOfWeek)
        .sort((a, b) => a.period - b.period);
    
    // 渲染课程列表
    if (dayCourses.length === 0) {
        daySchedule.innerHTML = '<p style="text-align:center;color:#999;padding:40px">当天没有课程</p>';
        return;
    }

    daySchedule.innerHTML = dayCourses.map(course => `
        <div class="day-course-card" style="background:${course.color};color:${getContrastColor(course.color)}">
            <div class="day-course-time">
                <div class="period">第${course.period}节</div>
                <div>${PERIOD_TIMES[course.period]}</div>
            </div>
            <div class="day-course-info">
                <h3>${course.name}</h3>
                ${course.teacher ? `<p><i class="fas fa-user"></i> ${course.teacher}</p>` : ''}
                ${course.classroom ? `<p><i class="fas fa-map-marker-alt"></i> ${course.classroom}</p>` : ''}
            </div>
            <div class="day-course-actions">
                <button onclick="openModal(${JSON.stringify(course).split('"').join('&quot;')})" class="btn-edit"><i class="fas fa-edit"></i></button>
                <button onclick="deleteCourse('${course.id}')" class="btn-delete"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// 获取对比色（根据背景色返回黑或白）
function getContrastColor(hexColor) {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 128 ? '#000000' : '#FFFFFF';
}

// 更新列表视图
function updateListView() {
    const courses = getCourses();
    const filterValue = filterWeekday.value;

    let filteredCourses = courses;
    if (filterValue !== 'all') {
        filteredCourses = courses.filter(c => c.weekday === parseInt(filterValue));
    }

    filteredCourses.sort((a, b) => {
        if (a.weekday !== b.weekday) return a.weekday - b.weekday;
        return a.period - b.period;
    });

    if (filteredCourses.length === 0) {
        courseList.innerHTML = '<p style="text-align:center;color:#999;padding:40px">暂无课程</p>';
        return;
    }

    courseList.innerHTML = filteredCourses.map(course => `
        <div class="course-item" style="border-left:4px solid ${course.color}">
            <div class="course-item-info">
                <h4>${course.name}</h4>
                <div class="course-item-meta">
                    <span><i class="fas fa-calendar"></i> ${WEEKDAYS[course.weekday]}</span>
                    <span><i class="fas fa-clock"></i> 第${course.period}节 ${PERIOD_TIMES[course.period]}</span>
                    ${course.teacher ? `<span><i class="fas fa-user"></i> ${course.teacher}</span>` : ''}
                    ${course.classroom ? `<span><i class="fas fa-map-marker-alt"></i> ${course.classroom}</span>` : ''}
                </div>
            </div>
            <div class="course-item-actions">
                <button onclick="openModal(${JSON.stringify(course).split('"').join('&quot;')})" class="btn-edit"><i class="fas fa-edit"></i></button>
                <button onclick="deleteCourse('${course.id}')" class="btn-delete"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// 更新空状态
function updateEmptyState() {
    const courses = getCourses();
    emptyState.style.display = courses.length === 0 ? 'block' : 'none';
}

// 更新所有视图
function updateAllViews() {
    updateStats();
    updateWeekView();
    updateDayView();
    updateListView();
    updateEmptyState();
}

// 切换视图
function switchView(view) {
    viewTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.view === view);
    });
    weekView.style.display = view === 'week' ? 'block' : 'none';
    dayView.style.display = view === 'day' ? 'block' : 'none';
    listView.style.display = view === 'list' ? 'block' : 'none';
}

// 初始化
function init() {
    // 绑定事件
    addBtn.addEventListener('click', () => openModal());
    closeModal.addEventListener('click', closeModalHandler);
    cancelBtn.addEventListener('click', closeModalHandler);
    deleteBtn.addEventListener('click', handleDelete);
    courseForm.addEventListener('submit', handleSubmit);

    // 视图切换
    viewTabs.forEach(tab => {
        tab.addEventListener('click', () => switchView(tab.dataset.view));
    });

    // 日视图导航
    prevDay.addEventListener('click', () => {
        currentDay.setDate(currentDay.getDate() - 1);
        updateDayView();
    });
    nextDay.addEventListener('click', () => {
        currentDay.setDate(currentDay.getDate() + 1);
        updateDayView();
    });

    // 列表筛选
    filterWeekday.addEventListener('change', updateListView);

    // 清空全部
    clearAllBtn.addEventListener('click', () => {
        if (confirm('确定要清空所有课程吗？此操作不可撤销！')) {
            saveCourses([]);
            showToast('已清空所有课程');
            updateAllViews();
        }
    });

    // 颜色预设
    colorPresets.forEach(preset => {
        preset.addEventListener('click', () => {
            color.value = preset.dataset.color;
        });
    });

    // 点击弹窗外部关闭
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModalHandler();
    });

    // 初始化
    updateTime();
    updateAllViews();

    // 每分钟更新时间
    setInterval(updateTime, 60000);
}

// DOM加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}