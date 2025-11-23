var selectedBackground = '';
var currentPostIndexForComment = null;
var posts = JSON.parse(localStorage.getItem('posts')) || [];
var emojis = [
    '😀','😁','😂','🤣','😄','😅','😆','😉','😊','😋',
    '😎','😍','😘','😗','😙','😚','🙂','🤗','🤩','🤔',
    '🤨','😐','😑','😶','🙄','😏','😮','🤥','😌','😔',
    '😥','😴','😷','🤒','🤕','🤢','🤮','🤧','😇','🤠',
    '🥳','🤯','🥵','🥶','😱','😨😰','😢','😭','😤',
    '😠','😡','🤬','😈','👿','💀','👻','👽','🤖','💩',
    '👍','👎','👏','🙌','🙏','❤️','💔','💯','✨','🔥',
    '🎉','💡','🚀','🌟','🌈','☀️','🌙','🌸','🌼'
];

function showEmojiPicker() {
    var emojiPicker = document.getElementById('emojiPicker');
    if(!emojiPicker) return;
    emojiPicker.innerHTML = '';
    emojis.forEach(function(e) {
        var span = document.createElement('span');
        span.textContent = e;
        span.onclick = function(){ insertEmoji(e); };
        emojiPicker.appendChild(span);
    });
}

function EmojiPicker(event) {
    var emojiPicker = document.getElementById('emojiPicker');
    if(!emojiPicker) return;
    emojiPicker.style.display = (emojiPicker.style.display === 'flex') ? 'none' : 'flex';
    if(event) event.stopPropagation();
}

function insertEmoji(emoji) {
    var textarea = document.getElementById('userpost');
    if(!textarea) return;
    var start = textarea.selectionStart;
    var end = textarea.selectionEnd;
    textarea.value = textarea.value.substring(0,start) + emoji + textarea.value.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
    textarea.focus();
    document.getElementById('emojiPicker').style.display = 'none';
}

function savePosts() {
    localStorage.setItem('posts', JSON.stringify(posts));
}

function createPost() {
    var user = getLoggedInUser();
    var message = document.getElementById('userpost').value.trim();
    if(!user || message === '') { showMessageBox('Please write a post.'); return; }

    var post = {
        id: Date.now(),
        name: user.username,
        message: message,
        isLiked: false,
        time: new Date().toISOString(),
        background: selectedBackground,
        comments: []
    };
    posts.unshift(post);
    savePosts();
    displayPosts();
    document.getElementById('userpost').value = '';
    selectedBackground = '';
}

function likePost(index) {
    if(posts[index]) {
        posts[index].isLiked = !posts[index].isLiked;
        savePosts();
        displayPosts();
    }
}

function deletePost(index) {
    var user = getLoggedInUser();
    if (!user || posts[index].name !== user.username) {
        showMessageBox('You can only delete your own posts.');
        return;
    }
    
    if(posts[index] && confirm('Are you sure you want to delete this post?')) {
        posts.splice(index,1);
        savePosts();
        displayPosts();
    }
}

function addComment(index) {
    if(posts[index]) {
        currentPostIndexForComment = index;
        document.getElementById('commentModal').style.display = 'block';
        document.getElementById('commentInput').value = '';
    }
}

function submitComment() {
    var user = getLoggedInUser();
    var text = document.getElementById('commentInput').value.trim();
    if(text !== '' && currentPostIndexForComment !== null && user) {
        posts[currentPostIndexForComment].comments.push({
            name: user.username,
            text: text,
            time: new Date().toLocaleString()
        });
        savePosts();
        displayPosts();
        closeCommentModal();
    } else {
        showMessageBox('Please enter a comment.');
    }
}

function closeCommentModal() {
    document.getElementById('commentModal').style.display = 'none';
    document.getElementById('commentInput').value = '';
    currentPostIndexForComment = null;
}

function setTheme(color) {
    var textarea = document.getElementById('userpost');
    if(textarea) {
        textarea.style.backgroundColor = color;
        selectedBackground = color;
    }
}

function removeBackground() {
    var textarea = document.getElementById('userpost');
    if(textarea) {
        textarea.style.backgroundColor = '';
        selectedBackground = '';
    }
}

function displayPosts() {
    var postsDiv = document.getElementById('posts');
    var loggedInUser = getLoggedInUser();

    if(!postsDiv || !loggedInUser) return; 

    var searchQuery = document.getElementById('searchInput')?.value.toLowerCase() || '';
    var sortOption = document.getElementById('sortSelect')?.value || 'latest';

    var workingPosts = [...posts]; 
    
    if (searchQuery) {
        workingPosts = workingPosts.filter(p => p.message.toLowerCase().includes(searchQuery));
    }

    if(sortOption === 'latest') workingPosts.sort((a,b)=>b.id - a.id);
    if(sortOption === 'oldest') workingPosts.sort((a,b)=>a.id - b.id);
    if(sortOption === 'mostLiked') {
        workingPosts.sort((a,b)=>(b.isLiked?1:0)-(a.isLiked?1:0));
    }

    postsDiv.innerHTML = '';
    
    if (workingPosts.length === 0) {
        postsDiv.innerHTML = '<div style="text-align:center; padding: 20px; color: #888;">No posts found matching your criteria.</div>';
        return;
    }

    workingPosts.forEach((p)=>{
        var originalIndex = posts.findIndex(op => op.id === p.id);
        if (originalIndex === -1) return;

        var deleteButton = (p.name === loggedInUser.username) 
            ? `<button onclick="deletePost(${originalIndex})">🗑️ Delete</button>`
            : '';

        var postEl = document.createElement('div');
        postEl.className = 'post';
        postEl.style.backgroundColor = p.background || '#fff';
        postEl.style.color = p.background ? '#fff':'#333';

        var liked = p.isLiked ? '❤️':'🤍';
        
        postEl.innerHTML = `
            <div class="name">${p.name}</div>
            <div class="time">${new Date(p.time).toLocaleString()}</div>
            <div class="message">${p.message}</div>
            <div class="post-actions">
                <button onclick="likePost(${originalIndex})">${liked}</button>
                <button onclick="addComment(${originalIndex})">💬 Comment (${p.comments.length})</button>
                ${deleteButton}
            </div>
            <div class="comments">
                ${p.comments.map(c=>`<div class="comment-item">• **${c.name || 'Anonymous'}**: ${c.text} (${c.time})</div>`).join('')}
            </div>
        `;
        postsDiv.appendChild(postEl);
    });

    savePosts();
}

function showMessageBox(message) {
    var msgBox = document.getElementById('customMessageBox');
    var msgText = document.getElementById('messageBoxText');
    if(msgBox && msgText){
        msgText.textContent = message;
        msgBox.style.display = 'block';
    } else {
        alert(message);
    }
}

function hideMessageBox() {
    var msgBox = document.getElementById('customMessageBox');
    if(msgBox) msgBox.style.display = 'none';
}

function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

function signUp(event){
    event.preventDefault();
    var username = document.getElementById('usernameSignup').value.trim();
    var email = document.getElementById('emailSignup').value.trim().toLowerCase();
    var password = document.getElementById('passwordSignup').value;

    if(!username || !email || !password) { displaySignupMessage('Fill all fields.'); return; }

    var users = getUsers();
    if(users.some(u=>u.email===email)){ displaySignupMessage('Email already exists.'); return; }

    users.push({username,email,password});
    saveUsers(users);
    displaySignupMessage('Signup successful!', true);
    setTimeout(()=>{ window.location.href='login.html'; },1500);
}

function displaySignupMessage(msg, success=false){
    var el = document.getElementById('messageSignup');
    if(el){ el.style.color = success?'green':'red'; el.textContent = msg; }
}

function login(event){
    event.preventDefault();
    var email = document.getElementById('emailLogin').value.trim().toLowerCase();
    var password = document.getElementById('passwordLogin').value;
    if(!email || !password) { displayLoginMessage('Enter email & password.'); return; }

    var users = getUsers();
    var user = users.find(u=>u.email===email && u.password===password);
    if(!user){ displayLoginMessage('Invalid email or password.'); return; }

    localStorage.setItem('loggedInUser', JSON.stringify(user)); 
    window.location.href = 'feed.html';
}

function displayLoginMessage(msg){
    var el = document.getElementById('loginMessage');
    if(el){ el.style.color='red'; el.textContent=msg; }
}

function getLoggedInUser(){
    return JSON.parse(localStorage.getItem('loggedInUser')); 
}

function logout(){
    localStorage.removeItem('loggedInUser'); 
    window.location.href = 'login.html';
}

function initializeFeed(){
    var user = getLoggedInUser();
    if(!user){ window.location.href='login.html'; return; }

    document.getElementById('currentUserName').textContent = `Welcome, ${user.username}`;
    document.getElementById('createPostBtn')?.addEventListener('click', createPost);
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    document.getElementById('searchInput')?.addEventListener('input', displayPosts);
    document.getElementById('sortSelect')?.addEventListener('change', displayPosts);
    
    displayPosts();
}

function initializeLogin(){
    document.getElementById('loginForm')?.addEventListener('submit', login);
}

function initializeSignup(){
    document.getElementById('signupForm')?.addEventListener('submit', signUp);
}

document.addEventListener('DOMContentLoaded',function(){
    var page = window.location.pathname.split("/").pop();
    if(page==='signup.html') initializeSignup();
    if(page==='login.html') initializeLogin();
    if(page==='feed.html') initializeFeed();
    showEmojiPicker();

    var regBtn = document.getElementById('registrationBtn');
    if(regBtn){
        regBtn.addEventListener('click', function(){
            window.location.href = 'signup.html';
        });
    }
    var signInBtn = document.getElementById('signinBtn');
    if(signInBtn){
        signInBtn.addEventListener('click', function(){
            window.location.href = 'login.html';
        });
    }
});

document.addEventListener('click',function(event){
    var picker = document.getElementById('emojiPicker');
    var btn = document.querySelector('.emoji-button');
    if(picker?.style.display==='flex' && !picker.contains(event.target) && (!btn || !btn.contains(event.target))){
        picker.style.display='none';
    }
});
