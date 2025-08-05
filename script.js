// Quiz App JavaScript
class QuizApp {
  constructor() {
    this.currentQuestion = 0;
    this.score = 0;
    this.questions = [];
    this.selectedCategory = '19';
    this.selectedDifficulty = 'easy';
    this.timer = null;
    this.timeLeft = 15;
    this.isQuizActive = false;
    
    this.init();
  }

  init() {
    this.bindEvents();
    this.loadTheme();
    this.showSettings();
  }

  bindEvents() {
    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
    
    // Quiz controls
    document.getElementById('startQuiz').addEventListener('click', () => this.startQuiz());
    document.getElementById('nextSetBtn').addEventListener('click', () => this.loadNextSet());
    document.getElementById('restartBtn').addEventListener('click', () => this.restartQuiz());
    document.getElementById('playAgainBtn').addEventListener('click', () => this.restartQuiz());
    
    // Settings
    document.getElementById('categorySelect').addEventListener('change', (e) => {
      this.selectedCategory = e.target.value;
    });
    document.getElementById('difficultySelect').addEventListener('change', (e) => {
      this.selectedDifficulty = e.target.value;
    });
  }

  toggleTheme() {
    const body = document.body;
    body.classList.toggle('light-mode');
    const isLightMode = body.classList.contains('light-mode');
    localStorage.setItem('theme', isLightMode ? 'light' : 'dark');
  }

  loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      document.body.classList.add('light-mode');
    }
  }

  async startQuiz() {
    this.currentQuestion = 0;
    this.score = 0;
    this.isQuizActive = true;
    
    this.showQuizContent();
    await this.loadQuestions();
    this.displayQuestion();
    this.startTimer();
  }

  async loadQuestions() {
    try {
      const questions = [];
      
      // Load from Open Trivia DB
      const triviaQuestions = await this.fetchTriviaQuestions();
      questions.push(...triviaQuestions);
      
      // Add custom math questions
      const mathQuestions = this.generateMathQuestions();
      questions.push(...mathQuestions);
      
      // Shuffle questions
      this.questions = this.shuffleArray(questions).slice(0, 10);
      
    } catch (error) {
      console.error('Error loading questions:', error);
      // Fallback to only custom questions
      this.questions = this.generateMathQuestions().slice(0, 10);
    }
  }

  async fetchTriviaQuestions() {
    const baseUrl = 'https://opentdb.com/api.php';
    const amount = 5;
    let category = this.selectedCategory;
    let difficulty = this.selectedDifficulty;
    
    // Handle mixed categories
    if (category === 'mixed') {
      category = Math.random() < 0.5 ? '19' : '18';
    }
    
    // Handle mixed difficulty
    if (difficulty === 'mixed') {
      const difficulties = ['easy', 'medium', 'hard'];
      difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
    }
    
    const url = `${baseUrl}?amount=${amount}&category=${category}&difficulty=${difficulty}&type=multiple`;
    const response = await fetch(url);
    const data = await response.json();
    
    return data.results.map(q => ({
      question: this.decodeHtml(q.question),
      options: this.shuffleArray([...q.incorrect_answers, q.correct_answer].map(this.decodeHtml)),
      correct: this.decodeHtml(q.correct_answer),
      type: 'trivia'
    }));
  }

  generateMathQuestions() {
    const questions = [];
    const operations = [
      { symbol: '+', fn: (a, b) => a + b },
      { symbol: '-', fn: (a, b) => a - b },
      { symbol: '×', fn: (a, b) => a * b },
      { symbol: '÷', fn: (a, b) => Math.round((a / b) * 100) / 100 }
    ];
    
    for (let i = 0; i < 5; i++) {
      const operation = operations[Math.floor(Math.random() * operations.length)];
      let a, b, answer;
      
      switch (operation.symbol) {
        case '+':
          a = Math.floor(Math.random() * 50) + 1;
          b = Math.floor(Math.random() * 50) + 1;
          answer = operation.fn(a, b);
          break;
        case '-':
          a = Math.floor(Math.random() * 50) + 10;
          b = Math.floor(Math.random() * a) + 1;
          answer = operation.fn(a, b);
          break;
        case '×':
          a = Math.floor(Math.random() * 12) + 1;
          b = Math.floor(Math.random() * 12) + 1;
          answer = operation.fn(a, b);
          break;
        case '÷':
          b = Math.floor(Math.random() * 10) + 1;
          a = b * (Math.floor(Math.random() * 10) + 1);
          answer = operation.fn(a, b);
          break;
      }
      
      // Generate wrong answers
      const wrongAnswers = [];
      for (let j = 0; j < 3; j++) {
        let wrong = answer + (Math.floor(Math.random() * 10) - 5);
        if (wrong === answer || wrongAnswers.includes(wrong)) {
          wrong = answer + (j + 1) * (Math.random() < 0.5 ? 1 : -1);
        }
        wrongAnswers.push(wrong);
      }
      
      questions.push({
        question: `What is ${a} ${operation.symbol} ${b}?`,
        options: this.shuffleArray([answer, ...wrongAnswers].map(String)),
        correct: String(answer),
        type: 'math'
      });
    }
    
    return questions;
  }

  decodeHtml(html) {
    const txt = document.createElement('textarea');
    txt.innerHTML = html;
    return txt.value;
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  displayQuestion() {
    if (this.currentQuestion >= this.questions.length) {
      this.endQuiz();
      return;
    }

    const question = this.questions[this.currentQuestion];
    document.getElementById('questionText').textContent = question.question;
    document.getElementById('questionCounter').textContent = `Question ${this.currentQuestion + 1}/${this.questions.length}`;
    document.getElementById('scoreDisplay').textContent = `Score: ${this.score}`;

    const optionsContainer = document.getElementById('optionsContainer');
    optionsContainer.innerHTML = '';

    question.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.className = 'option-btn';
      button.textContent = option;
      button.addEventListener('click', () => this.selectAnswer(option));
      optionsContainer.appendChild(button);
    });

    this.resetTimer();
  }

  selectAnswer(selectedOption) {
    if (!this.isQuizActive) return;

    this.isQuizActive = false;
    clearInterval(this.timer);

    const question = this.questions[this.currentQuestion];
    const isCorrect = selectedOption === question.correct;
    
    if (isCorrect) {
      this.score++;
    }

    // Highlight answers
    const options = document.querySelectorAll('.option-btn');
    options.forEach(option => {
      if (option.textContent === question.correct) {
        option.classList.add('correct');
      } else if (option.textContent === selectedOption && !isCorrect) {
        option.classList.add('incorrect');
      }
    });

    // Show feedback
    const feedback = document.getElementById('feedback');
    const feedbackText = document.getElementById('feedbackText');
    feedback.style.display = 'block';
    feedbackText.textContent = isCorrect ? 'Correct! 🎉' : `Incorrect! The answer was: ${question.correct}`;
    feedback.style.backgroundColor = isCorrect ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)';

    // Update score display
    document.getElementById('scoreDisplay').textContent = `Score: ${this.score}`;

    // Auto-advance after 2 seconds
    setTimeout(() => {
      this.nextQuestion();
    }, 2000);
  }

  nextQuestion() {
    this.currentQuestion++;
    this.isQuizActive = true;
    document.getElementById('feedback').style.display = 'none';
    
    if (this.currentQuestion < this.questions.length) {
      this.displayQuestion();
      this.startTimer();
    } else {
      this.endQuiz();
    }
  }

  startTimer() {
    this.timeLeft = 15;
    this.updateTimerDisplay();
    
    this.timer = setInterval(() => {
      this.timeLeft--;
      this.updateTimerDisplay();
      
      if (this.timeLeft <= 0) {
        clearInterval(this.timer);
        this.selectAnswer(null); // Timeout
      }
    }, 1000);
  }

  resetTimer() {
    clearInterval(this.timer);
    this.timeLeft = 15;
    this.updateTimerDisplay();
  }

  updateTimerDisplay() {
    const timerFill = document.getElementById('timerFill');
    const timerDisplay = document.getElementById('timerDisplay');
    
    const percentage = (this.timeLeft / 15) * 100;
    timerFill.style.width = `${percentage}%`;
    timerDisplay.textContent = `${this.timeLeft}s`;
    
    // Change color based on time left
    if (this.timeLeft <= 5) {
      timerFill.style.backgroundColor = '#ef4444';
    } else if (this.timeLeft <= 10) {
      timerFill.style.backgroundColor = '#f59e0b';
    } else {
      timerFill.style.backgroundColor = '#22c55e';
    }
  }

  endQuiz() {
    clearInterval(this.timer);
    this.isQuizActive = false;
    
    document.getElementById('quizContent').style.display = 'none';
    document.getElementById('results').style.display = 'block';
    
    const finalScore = document.getElementById('finalScore');
    const scorePercentage = document.getElementById('scorePercentage');
    const scoreMessage = document.getElementById('scoreMessage');
    
    finalScore.textContent = `${this.score}/${this.questions.length}`;
    
    const percentage = Math.round((this.score / this.questions.length) * 100);
    scorePercentage.textContent = `${percentage}%`;
    
    if (percentage >= 90) {
      scoreMessage.textContent = 'Excellent! 🏆';
    } else if (percentage >= 70) {
      scoreMessage.textContent = 'Great job! 👏';
    } else if (percentage >= 50) {
      scoreMessage.textContent = 'Good effort! 👍';
    } else {
      scoreMessage.textContent = 'Keep practicing! 💪';
    }
  }

  async loadNextSet() {
    this.currentQuestion = 0;
    this.score = 0;
    this.isQuizActive = true;
    
    document.getElementById('results').style.display = 'none';
    document.getElementById('quizContent').style.display = 'block';
    document.getElementById('nextSetBtn').style.display = 'none';
    
    await this.loadQuestions();
    this.displayQuestion();
    this.startTimer();
  }

  restartQuiz() {
    document.getElementById('results').style.display = 'none';
    document.getElementById('quizContent').style.display = 'none';
    this.showSettings();
  }

  showSettings() {
    document.getElementById('settingsPanel').style.display = 'block';
    document.getElementById('quizContent').style.display = 'none';
    document.getElementById('results').style.display = 'none';
  }

  showQuizContent() {
    document.getElementById('settingsPanel').style.display = 'none';
    document.getElementById('quizContent').style.display = 'block';
    document.getElementById('results').style.display = 'none';
  }
}

// Initialize the quiz app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new QuizApp();
});
