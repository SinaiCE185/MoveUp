// =============================================
// MOVEUP - FUNCIONALIDADES PRINCIPALES
// =============================================

// Claves utilizadas para guardar información en el navegador
const ROUTINES_KEY = "moveup-routines";
const PLAN_KEY = "moveup-weekly-plan";
const HISTORY_KEY = "moveup-training-history";

// Recuperar información guardada
let routines = JSON.parse(localStorage.getItem(ROUTINES_KEY)) || [];
let weeklyPlan = JSON.parse(localStorage.getItem(PLAN_KEY)) || [];
let trainingHistory = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

// =============================================
// 1. FILTROS DEL CATÁLOGO DE EJERCICIOS
// =============================================

const muscleFilter = document.getElementById("muscle-filter");
const equipmentFilter = document.getElementById("equipment-filter");
const exerciseCards = document.querySelectorAll(".exercise-card");
const noExercisesMessage = document.getElementById("no-exercises");

function filterExercises() {
    const selectedMuscle = muscleFilter.value;
    const selectedEquipment = equipmentFilter.value;
    let visibleExercises = 0;

    exerciseCards.forEach(function(card) {
        const matchesMuscle = selectedMuscle === "all" || card.dataset.muscle === selectedMuscle;
        const matchesEquipment = selectedEquipment === "all" || card.dataset.equipment === selectedEquipment;
        const isVisible = matchesMuscle && matchesEquipment;

        card.hidden = !isVisible;
        if (isVisible) visibleExercises++;
    });

    noExercisesMessage.hidden = visibleExercises !== 0;
}

muscleFilter.addEventListener("change", filterExercises);
equipmentFilter.addEventListener("change", filterExercises);

// =============================================
// 2. ELEMENTOS DE RUTINAS Y PLANIFICADOR
// =============================================

const routineNameInput = document.getElementById("routine-name");
const createRoutineButton = document.getElementById("create-routine");
const routineList = document.getElementById("routine-list");
const plannerRoutine = document.getElementById("planner-routine");
const plannerDay = document.getElementById("planner-day");
const assignRoutineButton = document.getElementById("assign-routine");
const weeklyPlanList = document.getElementById("weekly-plan-list");

// =============================================
// 3. MOSTRAR RUTINAS GUARDADAS
// =============================================

function displayRoutines() {
    routineList.innerHTML = "";

    if (routines.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-routines";
        emptyMessage.textContent = "Todavía no tienes rutinas guardadas.";
        routineList.appendChild(emptyMessage);
        return;
    }

    routines.forEach(function(routine) {
        const routineCard = document.createElement("article");
        routineCard.className = "routine-card";

        const title = document.createElement("h4");
        title.textContent = routine.name;

        const count = document.createElement("p");
        count.textContent = routine.exercises.length + " ejercicios";

        const exerciseList = document.createElement("ul");
        routine.exercises.forEach(function(exercise) {
            const item = document.createElement("li");
            item.textContent = exercise;
            exerciseList.appendChild(item);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-routine";
        deleteButton.dataset.id = routine.id;
        deleteButton.textContent = "Eliminar rutina";

        routineCard.append(title, count, exerciseList, deleteButton);
        routineList.appendChild(routineCard);
    });
}

// =============================================
// 4. CARGAR RUTINAS EN EL SELECTOR DEL PLAN
// =============================================

function loadPlannerRoutines() {
    const previousValue = plannerRoutine.value;
    plannerRoutine.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Selecciona una rutina";
    plannerRoutine.appendChild(placeholder);

    routines.forEach(function(routine) {
        const option = document.createElement("option");
        option.value = routine.id;
        option.textContent = routine.name;
        plannerRoutine.appendChild(option);
    });

    if (routines.some(function(routine) { return String(routine.id) === previousValue; })) {
        plannerRoutine.value = previousValue;
    }
}

// =============================================
// 5. CREAR RUTINAS
// =============================================

function createRoutine() {
    const routineName = routineNameInput.value.trim();
    const selectedCheckboxes = document.querySelectorAll(".exercise-checkbox:checked");

    if (routineName === "") {
        alert("Por favor, escribe un nombre para tu rutina.");
        return;
    }

    if (selectedCheckboxes.length === 0) {
        alert("Selecciona al menos un ejercicio.");
        return;
    }

    const selectedExercises = Array.from(selectedCheckboxes).map(function(checkbox) {
        return checkbox.closest(".exercise-card").querySelector("h3").textContent;
    });

    routines.push({
        id: Date.now(),
        name: routineName,
        exercises: selectedExercises
    });

    localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
    displayRoutines();
    loadPlannerRoutines();
    updateDashboardStats();

    routineNameInput.value = "";
    selectedCheckboxes.forEach(function(checkbox) { checkbox.checked = false; });
    alert("¡Tu rutina se creó correctamente!");
}

createRoutineButton.addEventListener("click", createRoutine);

// Eliminar rutinas mediante un solo evento delegado
routineList.addEventListener("click", function(event) {
    const deleteButton = event.target.closest(".delete-routine");
    if (!deleteButton) return;

    const routineId = Number(deleteButton.dataset.id);
    routines = routines.filter(function(routine) { return routine.id !== routineId; });

    localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
    displayRoutines();
    loadPlannerRoutines();
    updateDashboardStats();
});

// =============================================
// 6. MOSTRAR EL PLAN SEMANAL
// =============================================

const weekDays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

function displayWeeklyPlan() {
    weeklyPlanList.innerHTML = "";

    if (weeklyPlan.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-routines";
        emptyMessage.textContent = "Todavía no has organizado tus entrenamientos.";
        weeklyPlanList.appendChild(emptyMessage);
        return;
    }

    weekDays.forEach(function(day) {
        const dayWorkouts = weeklyPlan.filter(function(workout) { return workout.day === day; });
        if (dayWorkouts.length === 0) return;

        const dayCard = document.createElement("article");
        dayCard.className = "plan-day-card";

        const heading = document.createElement("h4");
        heading.textContent = day;
        dayCard.appendChild(heading);

        dayWorkouts.forEach(function(workout) {
            const workoutItem = document.createElement("div");
            workoutItem.className = "planned-workout";

            const workoutName = document.createElement("span");
            workoutName.textContent = workout.routineName;

            const actions = document.createElement("div");
            actions.className = "planned-workout-actions";

            const completeButton = document.createElement("button");
            completeButton.type = "button";
            completeButton.className = "complete-workout";
            completeButton.dataset.id = workout.id;
            completeButton.textContent = "Completar";

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-workout";
            deleteButton.dataset.id = workout.id;
            deleteButton.textContent = "Eliminar";

            actions.append(completeButton, deleteButton);
            workoutItem.append(workoutName, actions);
            dayCard.appendChild(workoutItem);
        });

        weeklyPlanList.appendChild(dayCard);
    });
}

// =============================================
// 7. ASIGNAR RUTINAS A LOS DÍAS
// =============================================

function assignRoutine() {
    const selectedDay = plannerDay.value;
    const selectedRoutineId = Number(plannerRoutine.value);

    if (selectedDay === "" || plannerRoutine.value === "") {
        alert("Selecciona un día y una rutina.");
        return;
    }

    const selectedRoutine = routines.find(function(routine) {
        return routine.id === selectedRoutineId;
    });

    if (!selectedRoutine) {
        alert("No se encontró la rutina seleccionada.");
        loadPlannerRoutines();
        return;
    }

    weeklyPlan.push({
        id: Date.now(),
        day: selectedDay,
        routineId: selectedRoutine.id,
        routineName: selectedRoutine.name
    });

    localStorage.setItem(PLAN_KEY, JSON.stringify(weeklyPlan));
    displayWeeklyPlan();
    plannerDay.value = "";
    plannerRoutine.value = "";
    alert("¡Entrenamiento agregado a tu plan semanal!");
}

assignRoutineButton.addEventListener("click", assignRoutine);

// Eliminar o completar entrenamientos del plan semanal
weeklyPlanList.addEventListener("click", function(event) {
    const deleteButton = event.target.closest(".delete-workout");
    const completeButton = event.target.closest(".complete-workout");

    if (!deleteButton && !completeButton) return;

    const workoutId = Number((deleteButton || completeButton).dataset.id);
    const workout = weeklyPlan.find(function(item) { return item.id === workoutId; });
    if (!workout) return;

    if (completeButton) {
        trainingHistory.unshift({
            id: Date.now(),
            routineName: workout.routineName,
            completedAt: new Date().toISOString()
        });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(trainingHistory));
    }

    weeklyPlan = weeklyPlan.filter(function(item) { return item.id !== workoutId; });
    localStorage.setItem(PLAN_KEY, JSON.stringify(weeklyPlan));
    displayWeeklyPlan();
    displayTrainingHistory();
    updateDashboardStats();
});

// =============================================
// 8. HISTORIAL Y PROGRESO
// =============================================

const historyList = document.getElementById("history-list");

function displayTrainingHistory() {
    historyList.innerHTML = "";

    if (trainingHistory.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-routines";
        emptyMessage.textContent = "Aún no has registrado entrenamientos. Cuando completes uno, aparecerá aquí.";
        historyList.appendChild(emptyMessage);
        return;
    }

    trainingHistory.forEach(function(record) {
        const item = document.createElement("article");
        item.className = "history-item";

        const name = document.createElement("strong");
        name.textContent = record.routineName;

        const date = document.createElement("span");
        date.textContent = new Date(record.completedAt).toLocaleString("es-MX", {
            dateStyle: "medium",
            timeStyle: "short"
        });

        item.append(name, date);
        historyList.appendChild(item);
    });
}

function isThisWeek(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const startOfWeek = new Date(today);
    const day = (today.getDay() + 6) % 7;
    startOfWeek.setDate(today.getDate() - day);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);
    return date >= startOfWeek && date < endOfWeek;
}

function updateDashboardStats() {
    const workoutsThisWeek = trainingHistory.filter(function(record) {
        return isThisWeek(record.completedAt);
    }).length;

    document.getElementById("stat-workouts").textContent = workoutsThisWeek;
    document.getElementById("stat-routines").textContent = routines.length;
    document.getElementById("stat-time").textContent = "0 min";
}

// =============================================
// 9. TEMPORIZADOR DE ENTRENAMIENTO
// =============================================

const timerDisplay = document.getElementById("timer-display");
const timerStart = document.getElementById("timer-start");
const timerPause = document.getElementById("timer-pause");
const timerReset = document.getElementById("timer-reset");
const timerMinutesInput = document.getElementById("timer-minutes");

let timerRemaining = 20 * 60;
let timerInterval = null;

function updateTimerDisplay() {
    const minutes = Math.floor(timerRemaining / 60);
    const seconds = timerRemaining % 60;
    timerDisplay.textContent = String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    const minutes = Math.max(1, Math.min(180, Number(timerMinutesInput.value) || 20));
    timerMinutesInput.value = minutes;
    timerRemaining = minutes * 60;
    updateTimerDisplay();
}

timerStart.addEventListener("click", function() {
    if (timerInterval !== null) return;

    if (timerRemaining <= 0) resetTimer();

    timerInterval = setInterval(function() {
        timerRemaining--;
        updateTimerDisplay();

        if (timerRemaining <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            alert("¡Tiempo terminado! Buen trabajo.");
        }
    }, 1000);
});

timerPause.addEventListener("click", function() {
    clearInterval(timerInterval);
    timerInterval = null;
});

timerReset.addEventListener("click", resetTimer);
timerMinutesInput.addEventListener("change", resetTimer);

// =============================================
// 10. INICIALIZAR LA APLICACIÓN
// =============================================

displayRoutines();
loadPlannerRoutines();
displayWeeklyPlan();
displayTrainingHistory();
updateDashboardStats();
updateTimerDisplay();
