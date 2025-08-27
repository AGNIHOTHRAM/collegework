const state = {
	activeRoute: 'dashboard',
	user: { id: 'guest', name: 'Guest Learner' },
	progress: JSON.parse(localStorage.getItem('progress') || '{}'),
	points: Number(localStorage.getItem('points') || 0),
	badges: JSON.parse(localStorage.getItem('badges') || '[]'),
	db: { courses: [] },
};

const ROUTES = ['dashboard', 'courses', 'simulations', 'quizzes', 'forum', 'admin'];

function saveProgress() {
	localStorage.setItem('progress', JSON.stringify(state.progress));
	localStorage.setItem('points', String(state.points));
	localStorage.setItem('badges', JSON.stringify(state.badges));
}

function setRoute(route) {
	if (!ROUTES.includes(route)) return;
	state.activeRoute = route;
	render();
}

function el(tag, attrs = {}, ...children) {
	const node = document.createElement(tag);
	Object.entries(attrs).forEach(([k, v]) => {
		if (k === 'class') node.className = v;
		else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
		else if (k === 'html') node.innerHTML = v;
		else if (k === 'style') node.setAttribute('style', v);
		else node.setAttribute(k, v);
	});
	children.flat().forEach(c => {
		if (c == null) return;
		if (typeof c === 'string' || typeof c === 'number') node.appendChild(document.createTextNode(String(c)));
		else node.appendChild(c);
	});
	return node;
}

function Navbar() {
	return el('div', { class: 'navbar' },
		el('div', { class: 'navbar-inner container' },
			el('div', { class: 'brand' }, 'LMS • AI/ML Fundamentals'),
			el('div', { class: 'nav' },
				...ROUTES.map(r => el('button', {
					class: state.activeRoute === r ? 'active' : '',
					onclick: () => setRoute(r)
				}, r[0].toUpperCase() + r.slice(1)))
			),
			el('div', { class: 'toolbar' },
				el('button', { class: 'ghost', onclick: exportData }, 'Export Progress'),
				el('button', { class: 'ghost', onclick: () => document.getElementById('importFile').click() }, 'Import Progress'),
				el('input', { id: 'importFile', type: 'file', accept: 'application/json', style: 'display:none', onchange: importData })
			)
		)
	);
}

function Dashboard() {
	const completed = Object.values(state.progress)
		.filter(v => v === true)
		.length;
	const total = 8;
	const percent = Math.round((completed / total) * 100);

	return el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Welcome, ', state.user.name),
			el('div', { class: 'actions' },
				el('span', { class: 'badge' }, 'Points: ', String(state.points)),
				el('span', { class: 'badge' }, 'Badges: ', String(state.badges.length))
			)
		),
		el('div', { class: 'card' },
			el('h3', {}, 'Your Progress'),
			el('div', { class: 'muted' }, 'Track modules you complete. Earn points and badges.'),
			el('div', { class: 'progress', title: percent + '%' }, el('div', { style: 'width:' + percent + '%' })),
		),
		el('div', { class: 'grid', style: 'margin-top:16px' },
			Card('Intro to AI', 'What is AI? History, fields, and applications.', 'courses', 'intro-ai'),
			Card('Data & Features', 'Datasets, features, train/test split.', 'courses', 'data-features'),
			Card('Linear Regression', 'Predict exam scores from study hours.', 'simulations', 'linreg'),
			Card('Classification', 'Visualize decision boundaries and errors.', 'simulations', 'classify'),
			Card('Evaluation', 'Accuracy, precision, recall, confusion matrix.', 'courses', 'evaluation'),
			Card('Quizzes', 'Check your understanding with questions.', 'quizzes', 'quiz-1'),
			Card('Forum', 'Ask questions and share insights.', 'forum'),
			Card('Admin', 'Manage content and modules.', 'admin')
		)
	);
}

function Card(title, desc, route, moduleId) {
	return el('div', { class: 'card' },
		el('h3', {}, title),
		el('div', { class: 'muted' }, desc),
		el('div', { style: 'margin-top:12px; display:flex; gap:10px; align-items:center;' },
			el('button', { class: 'primary', onclick: () => { if (route) setRoute(route); } }, 'Open'),
			moduleId ? el('span', { class: 'badge' }, state.progress[moduleId] ? 'Completed' : 'Not started') : null
		)
	);
}

function Courses() {
	const builtin = [
		{ id: 'intro-ai', title: 'Intro to AI', content: `AI is the study of systems that can perform tasks that normally require human intelligence. <span class="tooltip" data-tip="A subfield of AI focused on learning from data">Machine Learning</span> enables computers to learn patterns from data.` },
		{ id: 'data-features', title: 'Data & Features', content: `A <span class="tooltip" data-tip="A collection of examples (rows) with attributes (columns)">dataset</span> is split into train/test. Features are input variables; labels are targets.` },
		{ id: 'evaluation', title: 'Evaluation', content: `Common metrics: accuracy, precision, recall, F1. Use a <span class="tooltip" data-tip="Table showing counts of TP, FP, TN, FN">confusion matrix</span> for classification.` },
	];
	const custom = JSON.parse(localStorage.getItem('custom-mods') || '[]');
	const uploads = getUploads();

	return el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Course Modules'),
			el('div', { class: 'actions' }, el('button', { class: 'primary', onclick: () => setRoute('dashboard') }, 'Back'))
		),
		el('div', { class: 'grid' },
			...builtin.map(m => ModuleCard(m)),
			...custom.map(m => ModuleCard(m, true))
		),
		uploads.length ? el('div', { class: 'card', style: 'margin-top:16px' },
			el('h3', {}, 'Uploaded Media'),
			el('div', { class: 'media' },
				...uploads.map(u => MediaItem(u))
			)
		) : null
	);
}

function ModuleCard(m, isCustom = false) {
	return el('div', { class: 'card' },
		el('h3', {}, m.title + (isCustom ? ' (Custom)' : '')),
		el('div', { class: 'muted', html: m.content }),
		el('div', { style: 'margin-top:12px; display:flex; gap:10px; align-items:center;' },
			el('button', { class: 'primary', onclick: () => completeModule(m.id, 10) }, 'Mark Complete'),
			el('span', { class: 'badge' }, state.progress[m.id] ? 'Completed' : 'Not started')
		)
	);
}

function MediaItem(u) {
	if (u.type.startsWith('video/')) {
		return el('div', { class: 'card', style: 'flex:1' },
			el('div', { class: 'muted' }, u.name),
			el('video', { src: u.data, controls: true })
		);
	}
	return el('div', { class: 'card' },
		el('a', { href: u.data, download: u.name, target: '_blank' }, 'Download ', u.name)
	);
}

function getUploads() {
	const uploads = [];
	for (let i = 0; i < localStorage.length; i++) {
		const key = localStorage.key(i);
		if (key && key.startsWith('upload:')) {
			const data = localStorage.getItem(key) || '';
			const type = (data.split(';')[0] || '').replace('data:', '');
			uploads.push({ key, name: key.slice(7), type, data });
		}
	}
	return uploads;
}

function completeModule(id, points = 5) {
	state.progress[id] = true;
	state.points += points;
	if (!state.badges.includes('First Steps')) state.badges.push('First Steps');
	saveProgress();
	render();
}

function Simulations() {
	return el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Interactive Simulations'),
			el('div', { class: 'actions' }, el('button', { class: 'primary', onclick: () => setRoute('dashboard') }, 'Back'))
		),
		el('div', { class: 'grid' },
			LinearRegressionSim(),
			ClassificationSim()
		)
	);
}

function LinearRegressionSim() {
	const container = el('div', { class: 'card' },
		el('h3', {}, 'Linear Regression: Study Hours -> Exam Score'),
		el('div', { class: 'muted' }, 'Adjust learning rate and iterations to fit a line.'),
		el('div', { class: 'sim-canvas', id: 'linreg-canvas' }),
		el('div', { style: 'display:flex; gap:10px; align-items:center; margin-top:10px' },
			el('label', {}, 'Learning rate'),
			el('input', { id: 'lr', type: 'range', min: '0.001', max: '0.2', step: '0.001', value: '0.05', oninput: (e) => { container.querySelector('#lrv').textContent = Number(e.target.value).toFixed(3); train(+e.target.value, +container.querySelector('#iters').value); } }),
			el('span', { class: 'kbd', id: 'lrv' }, '0.05'),
			el('label', { style: 'margin-left:8px' }, 'Iterations'),
			el('input', { id: 'iters', type: 'range', min: '10', max: '400', step: '10', value: '100', oninput: (e) => { container.querySelector('#itv').textContent = e.target.value; train(+container.querySelector('#lr').value, +e.target.value); } }),
			el('span', { class: 'kbd', id: 'itv' }, '100')
		)
	);

	setTimeout(() => init());

	function init() {
		const points = Array.from({ length: 20 }, (_, i) => {
			const x = i * 0.5 + Math.random();
			const y = 10 + 8 * x + (Math.random() - 0.5) * 3;
			return { x, y };
		});
		container._points = points;
		container._theta = { b: 0, m: 0 };
		draw(points, container._theta);
	}

	function train(learningRate, iterations) {
		const points = container._points; const theta = container._theta;
		if (!points) return;
		for (let k = 0; k < iterations; k++) {
			let gradB = 0, gradM = 0;
			for (const { x, y } of points) {
				const yhat = theta.m * x + theta.b;
				gradB += (yhat - y);
				gradM += (yhat - y) * x;
			}
			gradB /= points.length; gradM /= points.length;
			theta.b -= learningRate * gradB;
			theta.m -= learningRate * gradM;
		}
		draw(points, theta);
	}

	function draw(points, theta) {
		const box = container.querySelector('#linreg-canvas');
		box.innerHTML = '';
		const w = box.clientWidth, h = box.clientHeight;
		const xscale = x => (x / 12) * (w - 20) + 10;
		const yscale = y => h - ((y - 5) / 120) * (h - 20) - 10;
		for (const p of points) {
			const dot = el('div', { style: `position:absolute; left:${xscale(p.x)}px; top:${yscale(p.y)}px; width:6px; height:6px; background:#4cc9f0; border-radius:999px;` });
			box.appendChild(dot);
		}
		const x1 = 0, x2 = 12;
		const y1 = theta.m * x1 + theta.b; const y2 = theta.m * x2 + theta.b;
		const line = el('div', { style: `position:absolute; left:${xscale(x1)}px; top:${yscale(y1)}px; width:2px; height:2px; background:transparent;` });
		line.innerHTML = `<svg width="${w}" height="${h}" style="position:absolute; left:-${xscale(x1)}px; top:-${yscale(y1)}px">
			<line x1="${xscale(x1)}" y1="${yscale(y1)}" x2="${xscale(x2)}" y2="${yscale(y2)}" stroke="${getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()}" stroke-width="2" />
		</svg>`;
		box.appendChild(line);
	}

	return container;
}

function ClassificationSim() {
	const container = el('div', { class: 'card' },
		el('h3', {}, 'Classification: Decision Boundary'),
		el('div', { class: 'muted' }, 'Toggle noise and visualize boundary.'),
		el('div', { class: 'tabbar' },
			el('button', { class: 'active', onclick: () => generate(0.1) }, 'Low Noise'),
			el('button', { onclick: () => generate(0.3) }, 'Med Noise'),
			el('button', { onclick: () => generate(0.5) }, 'High Noise')
		),
		el('div', { class: 'sim-canvas', id: 'cls-canvas' })
	);

	setTimeout(() => generate(0.1));

	function generate(noise) {
		const points = [];
		for (let i = 0; i < 180; i++) {
			const x = Math.random() * 10 - 5;
			const y = Math.random() * 10 - 5;
			const label = x * y + (Math.random() - 0.5) * noise > 0 ? 1 : 0;
			points.push({ x, y, label });
		}
		draw(points);
	}

	function draw(points) {
		const box = container.querySelector('#cls-canvas');
		box.innerHTML = '';
		const w = box.clientWidth, h = box.clientHeight;
		const xscale = x => (x + 5) / 10 * (w - 20) + 10;
		const yscale = y => h - ((y + 5) / 10 * (h - 20) + 10);
		for (const p of points) {
			const color = p.label ? '#22c55e' : '#ef4444';
			const dot = el('div', { style: `position:absolute; left:${xscale(p.x)}px; top:${yscale(p.y)}px; width:6px; height:6px; background:${color}; border-radius:999px; opacity:.9;` });
			box.appendChild(dot);
		}
		const boundary = el('div', { style: `position:absolute; left:0; top:0; width:${w}px; height:${h}px;` });
		boundary.innerHTML = `<svg width="${w}" height="${h}" style="position:absolute; left:0; top:0">
			<line x1="10" y1="${h-10}" x2="${w-10}" y2="10" stroke="#c8baff" stroke-width="1.5" stroke-dasharray="6 6" />
		</svg>`;
		box.appendChild(boundary);
	}

	return container;
}

function Quizzes() {
	const questions = [
		{ id: 'q1', q: 'What does a learning rate control?', options: ['Model capacity', 'Step size in gradient descent', 'Dataset size', 'Regularization strength'], a: 1 },
		{ id: 'q2', q: 'Train/test split is used to…', options: ['Speed up training', 'Evaluate generalization', 'Reduce features', 'Increase accuracy'], a: 1 },
	];

	const score = Number(localStorage.getItem('quizScore') || 0);

	const container = el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Quizzes & Assessments'),
			el('div', { class: 'actions' }, el('button', { class: 'primary', onclick: () => setRoute('dashboard') }, 'Back'))
		),
		el('div', { class: 'grid' },
			...questions.map((question, index) => QuestionCard(question, index + 1)),
			CodeExercise()
		),
		el('div', { style: 'margin-top:16px' }, el('span', { class: 'badge' }, 'Last score: ', String(score)))
	);

	return container;
}

function QuestionCard(question, number) {
	const chosen = state.progress[question.id];
	return el('div', { class: 'card' },
		el('h3', {}, `Q${number}. ${question.q}`),
		el('div', { class: 'grid' },
			...question.options.map((opt, idx) => el('button', {
				class: 'input',
				onclick: () => submitAnswer(question, idx)
			}, opt))
		),
		chosen != null ? el('div', { style: 'margin-top:10px' }, chosen === question.a ? el('span', { class: 'badge' }, 'Correct! +5') : el('span', { class: 'badge' }, 'Try again')) : null
	);
}

function submitAnswer(question, chosenIndex) {
	state.progress[question.id] = chosenIndex;
	if (chosenIndex === question.a) {
		state.points += 5;
		if (!state.badges.includes('Quiz Whiz')) state.badges.push('Quiz Whiz');
	}
	const correct = ['q1','q2'].filter(id => state.progress[id] === (id==='q1'?1:1)).length;
	localStorage.setItem('quizScore', String(correct));
	saveProgress();
	render();
}

function CodeExercise() {
	const starter = "# Complete predict function that returns m*x + b\n# m is slope, b is intercept\n\n\n\ndef predict(x, m, b):\n    return m * x + b\n\nprint(predict(5, 2, 1))  # -> 11\n";
	const container = el('div', { class: 'card' },
		el('h3', {}, 'Coding Exercise: Linear Prediction'),
		el('div', { class: 'muted' }, 'Edit and run pseudo-Python (evaluated in JS sandbox).'),
		el('div', { class: 'code-editor' }, el('textarea', { value: starter })),
		el('div', { style: 'margin-top:10px; display:flex; gap:10px' },
			el('button', { class: 'primary', onclick: () => runCode(container) }, 'Run'),
			el('button', { onclick: () => container.querySelector('textarea').value = starter }, 'Reset')
		),
		el('pre', { class: 'muted', style: 'white-space: pre-wrap; margin-top:8px', id: 'output' })
	);
	return container;
}

function runCode(container) {
	const code = container.querySelector('textarea').value;
	const output = container.querySelector('#output');
	try {
		const jsCode = code
			.replace(/^#.*$/gm, '')
			.replace(/def\s+(\w+)\((.*?)\):/g, 'function $1($2){')
			.replace(/\n\n/g, '\n')
			.replace(/\n\s+return\s+(.*)/g, '\nreturn ($1)')
			.replace(/\n$/g, '\n}')
			.replace(/print\((.*?)\)/g, 'console.log($1)');
		const logs = [];
		const consoleProxy = { log: (...args) => logs.push(args.join(' ')) };
		new Function('console', jsCode)(consoleProxy);
		output.textContent = logs.join('\n');
		state.points += 5; saveProgress(); render();
	} catch (err) {
		output.textContent = 'Error: ' + err.message;
	}
}

function Forum() {
	const messages = JSON.parse(localStorage.getItem('forum') || '[]');
	const container = el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Discussion Forum / Assistant'),
			el('div', { class: 'actions' }, el('button', { class: 'primary', onclick: () => setRoute('dashboard') }, 'Back'))
		),
		el('div', { class: 'card' },
			el('div', { class: 'grid', id: 'thread' },
				...messages.map(m => el('div', { class: 'badge' }, m.text))
			),
			el('div', { style: 'display:flex; gap:10px; margin-top:10px' },
				el('input', { class: 'input', id: 'msg', placeholder: 'Ask a question...' }),
				el('button', { class: 'primary', onclick: () => sendMessage(container) }, 'Send')
			)
		)
	);
	return container;
}

function sendMessage(container) {
	const input = container.querySelector('#msg');
	const text = input.value.trim(); if (!text) return;
	const messages = JSON.parse(localStorage.getItem('forum') || '[]');
	messages.push({ text, ts: Date.now() });
	localStorage.setItem('forum', JSON.stringify(messages));
	// naive hint bot
	const hint = getHint(text);
	if (hint) {
		messages.push({ text: '[Hint] ' + hint, ts: Date.now() });
		localStorage.setItem('forum', JSON.stringify(messages));
	}
	render();
}

function getHint(text) {
	text = text.toLowerCase();
	if (text.includes('learning rate')) return 'Learning rate controls the step size during gradient descent.';
	if (text.includes('train') && text.includes('test')) return 'Use train data to fit the model and test data to evaluate generalization.';
	if (text.includes('accuracy')) return 'Accuracy is correct predictions divided by total samples.';
	return 'Try adjusting parameters and visualizing outputs to build intuition!';
}

function Admin() {
	return el('div', { class: 'container' },
		el('div', { class: 'header' },
			el('div', { class: 'title' }, 'Admin Panel'),
			el('div', { class: 'actions' }, el('button', { class: 'primary', onclick: () => setRoute('dashboard') }, 'Back'))
		),
		el('div', { class: 'grid' },
			el('div', { class: 'card' },
				el('h3', {}, 'Upload Video or Slides'),
				el('input', { type: 'file', class: 'input', accept: 'video/*,.pdf,.ppt,.pptx', onchange: (e) => handleUpload(e) }),
				el('div', { class: 'muted' }, 'Files are stored locally in your browser session only.'),
			),
			el('div', { class: 'card' },
				el('h3', {}, 'Create Module'),
				el('input', { id: 'modtitle', class: 'input', placeholder: 'Module Title' }),
				el('textarea', { id: 'modcontent', class: 'input', placeholder: 'Short HTML content', style: 'height:100px' }),
				el('button', { class: 'primary', onclick: saveModule }, 'Save Module')
			)
		)
	);
}

function handleUpload(e) {
	const file = e.target.files[0]; if (!file) return;
	const reader = new FileReader();
	reader.onload = () => {
		const key = 'upload:' + file.name;
		localStorage.setItem(key, reader.result);
		alert('Uploaded to local storage: ' + file.name);
	};
	reader.readAsDataURL(file);
}

function saveModule() {
	const title = document.getElementById('modtitle').value.trim();
	const content = document.getElementById('modcontent').value.trim();
	if (!title || !content) return alert('Fill title and content');
	const id = 'mod:' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	const mods = JSON.parse(localStorage.getItem('custom-mods') || '[]');
	mods.push({ id, title, content });
	localStorage.setItem('custom-mods', JSON.stringify(mods));
	alert('Module saved');
}

function GlossaryModal() {
	const modal = el('div', { class: 'modal', id: 'glossary' },
		el('div', { class: 'content' },
			el('h3', {}, 'Glossary'),
			el('div', { class: 'grid' },
				el('div', { class: 'card' }, el('strong', {}, 'Learning rate'), el('div', { class: 'muted' }, 'Step size used in gradient descent updates.')),
				el('div', { class: 'card' }, el('strong', {}, 'Feature'), el('div', { class: 'muted' }, 'An input variable used to make predictions.')),
				el('div', { class: 'card' }, el('strong', {}, 'Label'), el('div', { class: 'muted' }, 'The target/answer associated with each example.'))
			),
			el('div', { style: 'margin-top:12px; text-align:right' }, el('button', { class: 'primary', onclick: () => modal.classList.remove('active') }, 'Close'))
		)
	);
	return modal;
}

function exportData() {
	const snapshot = {};
	for (let i = 0; i < localStorage.length; i++) {
		const key = localStorage.key(i);
		if (!key) continue;
		snapshot[key] = localStorage.getItem(key);
	}
	const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url; a.download = 'lms-progress.json';
	document.body.appendChild(a); a.click(); a.remove();
	URL.revokeObjectURL(url);
}

function importData(e) {
	const file = e.target.files[0]; if (!file) return;
	const reader = new FileReader();
	reader.onload = () => {
		try {
			const data = JSON.parse(String(reader.result || '{}'));
			Object.entries(data).forEach(([k, v]) => {
				try { localStorage.setItem(k, String(v)); } catch {}
			});
			state.progress = JSON.parse(localStorage.getItem('progress') || '{}');
			state.points = Number(localStorage.getItem('points') || 0);
			state.badges = JSON.parse(localStorage.getItem('badges') || '[]');
			alert('Progress imported');
			render();
		} catch (err) {
			alert('Invalid JSON');
		}
	};
	reader.readAsText(file);
}

function App() {
	return el('div', {}, Navbar(),
		el('main', {},
			state.activeRoute === 'dashboard' ? Dashboard() :
			state.activeRoute === 'courses' ? Courses() :
			state.activeRoute === 'simulations' ? Simulations() :
			state.activeRoute === 'quizzes' ? Quizzes() :
			state.activeRoute === 'forum' ? Forum() :
			state.activeRoute === 'admin' ? Admin() : Dashboard(),
		),
		el('div', { class: 'container' }, el('div', { style: 'margin-top:20px; display:flex; gap:10px; flex-wrap:wrap' },
			el('button', { class: 'primary', onclick: () => document.getElementById('glossary').classList.add('active') }, 'Open Glossary')
		)),
		GlossaryModal(),
		el('footer', {}, '© ', new Date().getFullYear(), ' LMS AI/ML Fundamentals')
	);
}

function render() {
	const app = document.getElementById('app');
	app.innerHTML = '';
	app.appendChild(App());
}

window.addEventListener('load', () => {
	render();
});