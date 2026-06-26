// DATA
let connection = new TikTokIOConnection(undefined);
let gameWords = [];
let gameSelectedWord = null;
let gameTimer = null;
let gameStatus = false;
let playerScores = {}; 

// Config
let confComment = false;
let confLike = false;
let confShare = false;
let confJoin = false;

// START
$(document).ready(() => {
    // Resize
    function resizeContainer() {
        let height = window.innerHeight;
        let width = Math.round((9 / 16) * height);
        $("#gameSize").html(width + 'x' + height);
        $(".container").outerWidth(width);
        $(".background").outerWidth(width);
        $(".printer").outerWidth(width);
        $(".animation").outerWidth(width);

        // Paper
        if (window.innerWidth >= 1366) {
            var paperHeight = $("#paperContainer").outerHeight() - 20;
        } else {
            var paperHeight = $("#paperContainer").outerHeight() + 7;
        }
        $("#paper").outerHeight(paperHeight);
    }
    resizeContainer();
    $(window).resize(function() {
        resizeContainer();
    });

    // Connect
    $("#targetConnect").click(function(e) {
        // Check
        if (gameStatus) {
            let targetLive = $("#targetUsername").val();
            connect(targetLive);
        } else {
            alert("Start game first!");
        }
    });

    // Test
    $("#btnPrepare").click(function(e) {
        // Check sound
        playSound(1);
        playSound(2);
        playSound(3);
        playSound(4);
        speakTTS(MSG_TEST);

        // Populate dummy
        for (let i = 0; i < 30; i++) {
            addContent("<div style='text-align:center;'>Welcome 🥳🥳🥳</div>");
        }

        // Load game
        loadGame();

        // Setting
        loadSetting();

        // Set
        gameStatus = true;
    });

    // Save config
    $("#btnSave").click(function(e) {
        loadSetting();
    });
})

/*
* GAME PLAY
*/

function speakTTS(msg) {
    speak(msg, {
        amplitude: 100,
        pitch: 100,
        speed: 150,
        wordgap: 5
    });
}

function censor(word) {
    let censored = [];
    let length = word.length;
    let target = Math.ceil(length / 2);

    let range_start = 2;
    let range_end = target;

    for (let i = 0; i < length; i++) {
        let c = word.charAt(i);
        if (i >= range_start && i <= range_end) {
            censored.push("*");
        } else {
            censored.push(c);
        }
    }

    return censored.join("");
}

function copyArray(a) {
    let b = [];
    for (i = 0; i < a.length; i++) {
        b[i] = a[i];
    }
    return b;
}

function shuffle(a) {
    let j, x, i;
    for (i = a.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        x = a[i];
        a[i] = a[j];
        a[j] = x;
    }
    return copyArray(a);
}

function countDown() {
    // Counter
    let timeleft = 99999; 

    // Clear
    if (gameTimer != null) {
        clearInterval(gameTimer);
    }

    // Start
    gameTimer = setInterval(function() {
        // Reset
        if (timeleft <= 0){
            clearInterval(gameTimer);
            loadGame();
        }

        // Set
        $("#gameTimeout").html(timeleft.toLocaleString() + "s");
        timeleft -= 1;

    }, 1000);
}

function loadGame() {
    // Check
    if (gameWords.length < 1) {
        gameWords = shuffle(WORDS);
    }

    // Load
    gameSelectedWord = gameWords.pop();

    // Set remain words
    $("#gameWords").html(gameWords.length);

    // Check
    if (typeof gameSelectedWord === 'string') {
        // Normalize
        splittedWord = gameSelectedWord.split("|");
        gameSelectedWord = splittedWord[1];

        // Set
        $("#textGuess").html("<div style='font-size:70%;padding-bottom:5px;'>" + splittedWord[0] + "</div>" + censor(gameSelectedWord));

        // Timeout
        countDown()

    } else {
        loadGame();
    }
}

function updateTop5Rank() {
    $('#top5-sidebar').css({
        'z-index': '99999',
        'position': 'absolute'
    });

    let sortedPlayers = Object.values(playerScores)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    
    let html = '';
    sortedPlayers.forEach((player) => {
        html += `
        <div style="display: flex; align-items: center; gap: 6px; background: #000000; padding: 3px 10px 3px 3px; border-radius: 50px; position: relative; z-index: 99999; border: 1px solid rgba(255,255,255,0.1);">
            <img src="${player.photoUrl}" style="width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1.5px solid #fff;" />
            <span style="font-size: 11px; font-weight: bold; color: #fff; font-family: sans-serif; white-space: nowrap; max-width: 90px; overflow: hidden; text-overflow: ellipsis;">${player.name}</span>
        </div>`;
    });
    
    $('#top5-sidebar').html(html);
}

function checkWinner(data, msg) {
    // Check type
    if (typeof gameSelectedWord === 'string' && typeof msg === 'string') {
        // Check answer
        if (gameSelectedWord.trim().toLowerCase() == msg.trim().toLowerCase()) {
            // Print Photo
            addPhoto(data, "winner");

            // Sound
            playSound(4);

            let userName = (data.user && (data.user.uniqueId || data.user.nickname)) ? (data.user.uniqueId || data.user.nickname) : 'Unknown';
            let photoUrl = (data.user && data.user.profilePictureUrl) ? data.user.profilePictureUrl : '/assets/img/image.png';
            let userId = (data.user && data.user.userId) ? data.user.userId : userName;
            
            if (!playerScores[userId]) {
                playerScores[userId] = { name: userName, photoUrl: photoUrl, score: 0 };
            }
            playerScores[userId].score += 1;
            updateTop5Rank(); 

            let tssMsg = MSG_WINNER.replace("|username|", userName);
            speakTTS(tssMsg);

            // Reload game
            loadGame();
        }
    }
}

function loadSetting() {
    // Load
    confComment = $("#confComment").prop('checked');
    confLike = $("#confLike").prop('checked');
    confShare = $("#confShare").prop('checked');
    confJoin = $("#confJoin").prop('checked');
}

/*
* LIVE TIKTOK
*/

function connect(targetLive) {
    if (targetLive !== '') {
        $('#stateText').text('Connecting...');
        $("#usernameTarget").html("@"+targetLive);
        connection.connect(targetLive, {
            enableExtendedGiftInfo: true
        }).then(state => {
            $('#stateText').text(`Connected ${state.roomId}`);
        }).catch(errorMessage => {
            $('#stateText').text(errorMessage);
        })
    } else {
        alert('Enter username first!');
    }
}

function sanitize(text) {
    return text.replace(/</g, '&lt;')
}

function isPendingStreak(data) {
    return data.giftType === 1 && !data.repeatEnd;
}

function playSound(mode) {
    document.getElementById("sfx"+mode).play();
}

function addContent(payload) {
    // Container
    let content = $('#paper');
    content.append("<div class='item'>" + payload + "</div>");

    // Scroll top bottom
    content.animate({ scrollTop: content.get(0).scrollHeight}, 30);
}

function addMessage(data, msg) {
    // DATA
    let userName = (data.user && (data.user.uniqueId || data.user.nickname)) ? (data.user.uniqueId || data.user.nickname) : 'Unknown';
    let message = sanitize(msg);

    // Check for voice
    let command = message.split(" ")[0];
    if (command == "/say" || command == "/ngomong") {
        // TTS
        let cleanText = message.replace("/say", "").replace("/ngomong", "");
        speakTTS(cleanText);

    } else {
        // Check setting
        if (confComment) {
            // Add
            addContent("<span style='font-weight: bold;'>" + userName + "</span>: " + message);

            // Sound
            playSound(1);
        }
        
    }
}

function addGift(data) {
    let userName = (data.user && (data.user.uniqueId || data.user.nickname)) ? (data.user.uniqueId || data.user.nickname) : 'Unknown';
    let giftName = data.gift && data.gift.name ? data.gift.name : 'gift';
    let repeatCount = data.repeatCount || 1;
    let msg;
    if (typeof MSG_GIFT !== 'undefined') {
        msg = MSG_GIFT.replace('|username|', userName);
    } else {
        msg = userName + ' sent a gift!';
    }
    msg += ` <span class='gift-highlight'>🎁 ${repeatCount} × ${sanitize(giftName)}</span>`;
    addContent(`<span class='gift-message'>${msg}</span>`);
    playSound(2);
}

function addPhoto(data, reason) {
    // Get username and profile photo
    let userName = (data.user && (data.user.uniqueId || data.user.nickname)) ? (data.user.uniqueId || data.user.nickname) : 'Unknown';
    let photoUrl = (data.user && data.user.profilePictureUrl) ? data.user.profilePictureUrl : '/assets/img/image.png';
    let label = reason === 'winner' ? '🏆 Winner!' : '';
    // Add to chat area
    addContent(`<span class='photo-message'><img src='${photoUrl}' alt='${userName}' class='profile-photo'/> <span class='photo-label'>${label}</span> <span class='photo-username'>${userName}</span></span>`);
}

// New chat comment received
connection.on('chat', (data) => {
    addMessage(data, data.comment);
    checkWinner(data, data.comment);
})

// New gift received
connection.on('gift', (data) => {
    addGift(data);
})

// Like
connection.on('like', (data) => {
    if (typeof data.totalLikeCount === 'number') {
        if (confLike) {
            let label = typeof data.label === 'string' ? data.label : '';
            let msg = label.replace('{0:user}', '');
            if (msg.includes('likes')) {
                msg = msg.replace('likes', `${data.likeCount} likes`);
            }
            // Only add message if not empty after replacements
            if (msg.trim() !== '') {
                addMessage(data, msg);
            }
        }
    }
})

// Share, Follow
connection.on('social', (data) => {
    // Check setting
    if (confShare) {
        // Print share
        let label = typeof data.label === 'string' ? data.label : '';
        addMessage(data, label.replace('{0:user}', ''));
    }
})

// Member join
connection.on('member', (data) => {
    // Check setting
    if (confJoin) {
        // Print join
        addMessage(data, "joined");
    }
})

// End
connection.on('streamEnd', () => {
    $('#stateText').text('Stream ended.');
})