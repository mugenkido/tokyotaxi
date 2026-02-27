// ============================================
// passengers.js - 乗客システム
// ============================================

class PassengerSystem {
  constructor() {
    this.currentPassenger = null;
    this.waitingPassenger = null;
    this.fareBase = 500;
    this.farePerDistance = 80;
    this.totalEarnings = 0;
    this.tripsCompleted = 0;
    this.pickupDistance = 0;
    this.targetDistance = 0;

    // Passenger templates
    this.passengerTypes = [
      {
        name: 'サラリーマン',
        icon: '👔',
        greetings: [
          'お疲れ様です。{dest}までお願いします。',
          'すみません、{dest}まで。急いでるんですが…',
          '{dest}までお願いできますか。終電逃しちゃって。',
        ],
        riding: [
          '…今日も残業でしたよ。',
          '…部長がまたうるさくてね。',
          '…来月から転職なんですよ。',
          '…',
        ],
        arriving: [
          'ありがとう。お釣りはいいですよ。',
          '助かりました。お疲れ様です。',
          'ここで大丈夫です。ありがとう。',
        ],
        tipChance: 0.3,
      },
      {
        name: '酔っ払い',
        icon: '🍺',
        greetings: [
          'うぇーい！{dest}！{dest}ね！お願いしまーす！',
          'あのー…{dest}…行ってくれます？ヒック…',
          '{dest}まで…大丈夫、吐かないから！多分！',
        ],
        riding: [
          'いやー今日は飲みすぎたわー。',
          '運転手さん聞いてよ〜、俺の彼女がさ〜…',
          'カラオケ楽しかったなー。もう一軒行く？あ、タクシーか。',
          'Zzz... すぴー...',
        ],
        arriving: [
          'うおっ、もう着いた！？ありがとー！',
          'サンキュー！チップ…あ、小銭ないわ。ごめん！',
          'ここここ！ありがとねー！',
        ],
        tipChance: 0.5,
      },
      {
        name: 'カップル',
        icon: '💑',
        greetings: [
          '{dest}までお願いします。ね、楽しかったね。',
          'すみません、{dest}まで。',
          '{dest}でお願いします。',
        ],
        riding: [
          '今度はどこ行こっか。',
          '今日のディナー美味しかったね。',
          'ねえ、次いつ会える？…えへへ。',
          '…（小声で話している）…',
        ],
        arriving: [
          'ありがとうございます。おやすみなさい。',
          'ここで大丈夫です。ありがとう。',
          'お世話になりました。',
        ],
        tipChance: 0.2,
      },
      {
        name: '外国人観光客',
        icon: '🧳',
        greetings: [
          'Sumimasen! {dest} please! ...お願いします？',
          '{dest}... ここ、行けますか？ Oh, {dest} onegaishimasu!',
          'Hello! Can you take us to {dest}? えっと…{dest}！',
        ],
        riding: [
          'Tokyo is so beautiful at night! Sugoi!',
          'このタクシー、すごく clean ですね！',
          'ラーメン食べた！Oishikatta!',
          'Shibuya crossing was amazing!',
        ],
        arriving: [
          'Thank you! Arigatou gozaimashita!',
          'How much? あ、okay! Thank you so much!',
          'Sugoi service! Thank you!',
        ],
        tipChance: 0.6,
      },
      {
        name: 'ホステス',
        icon: '👠',
        greetings: [
          '{dest}までお願いしまーす。',
          'お兄さん、{dest}まで。同伴の後なの。',
          '{dest}ね。ありがと。',
        ],
        riding: [
          '今日のお客さん面白かったわ。',
          'ネイル可愛くない？昨日変えたの。',
          '…ふぅ、やっと帰れる。',
          '明日も指名入ってるのよね…',
        ],
        arriving: [
          'ありがとう。お釣りいらないわ。',
          'ここでいいわ。ありがと。',
          'お兄さん優しいね。また乗るわ。',
        ],
        tipChance: 0.7,
      },
      {
        name: '若い女性',
        icon: '👩',
        greetings: [
          '{dest}までお願いします。',
          'あの、{dest}まで行けますか？',
          '{dest}で降ろしてください。',
        ],
        riding: [
          '…（スマホを見ている）…',
          '友達と飲んでて遅くなっちゃって。',
          '…夜のタクシーって落ち着きますね。',
          '…',
        ],
        arriving: [
          'ありがとうございます。',
          'ここで大丈夫です。ありがとう。',
          '助かりました。おやすみなさい。',
        ],
        tipChance: 0.15,
      },
    ];

    this.destinations = [
      { name: '渋谷駅', distance: 800, area: '渋谷' },
      { name: '新宿歌舞伎町', distance: 1200, area: '新宿' },
      { name: '六本木ヒルズ', distance: 600, area: '六本木' },
      { name: '東京タワー', distance: 1000, area: '港区' },
      { name: '銀座四丁目', distance: 900, area: '銀座' },
      { name: '品川駅', distance: 1500, area: '品川' },
      { name: '池袋サンシャイン', distance: 1800, area: '池袋' },
      { name: '浅草雷門', distance: 2000, area: '浅草' },
      { name: '恵比寿ガーデンプレイス', distance: 700, area: '恵比寿' },
      { name: '赤坂見附', distance: 500, area: '赤坂' },
      { name: '目黒駅', distance: 1100, area: '目黒' },
      { name: '中目黒', distance: 850, area: '中目黒' },
      { name: '表参道', distance: 650, area: '表参道' },
      { name: '秋葉原', distance: 1600, area: '秋葉原' },
    ];

    this.spawnTimer = 0;
    this.spawnInterval = 600; // frames until next passenger
    this.dialogueTimer = 0;
    this.dialogueInterval = 300;
    this.currentDialogueIndex = 0;
  }

  update(state, showMessage) {
    // Spawn waiting passengers
    if (!this.currentPassenger && !this.waitingPassenger) {
      this.spawnTimer++;
      if (this.spawnTimer > this.spawnInterval) {
        this.spawnTimer = 0;
        this.spawnInterval = 300 + Math.random() * 400;
        this._spawnPassenger(state, showMessage);
      }
    }

    // Handle riding dialogue
    if (this.currentPassenger && this.currentPassenger.state === 'riding') {
      this.dialogueTimer++;
      if (this.dialogueTimer > this.dialogueInterval) {
        this.dialogueTimer = 0;
        this.dialogueInterval = 250 + Math.random() * 200;
        this._showRidingDialogue(showMessage);
      }

      // Check arrival
      const distTraveled = state.distance - this.pickupDistance;
      const remaining = this.targetDistance - distTraveled;
      if (remaining <= 0) {
        this._arriveAtDestination(state, showMessage);
      }
    }
  }

  _spawnPassenger(state, showMessage) {
    const type = this.passengerTypes[Math.floor(Math.random() * this.passengerTypes.length)];
    const dest = this.destinations[Math.floor(Math.random() * this.destinations.length)];

    this.waitingPassenger = {
      type: type,
      destination: dest,
      state: 'waiting',
    };

    showMessage(`${type.icon} 客が手を挙げています… [SPACE]で停車`, 0);
    return this.waitingPassenger;
  }

  pickupPassenger(state, showMessage) {
    if (!this.waitingPassenger) return false;
    if (state.speed > 15) {
      showMessage('⚠ 停車してから乗せてください', 2000);
      return false;
    }

    this.currentPassenger = this.waitingPassenger;
    this.currentPassenger.state = 'riding';
    this.waitingPassenger = null;
    this.pickupDistance = state.distance;
    this.targetDistance = this.currentPassenger.destination.distance;
    this.currentDialogueIndex = 0;
    this.dialogueTimer = 0;

    const greeting = this._randomFrom(this.currentPassenger.type.greetings)
      .replace('{dest}', this.currentPassenger.destination.name);

    showMessage(
      `<span class="passenger-name">${this.currentPassenger.type.icon} ${this.currentPassenger.type.name}</span>「${greeting}」`,
      5000
    );

    return true;
  }

  dropoffPassenger(state, showMessage) {
    if (!this.currentPassenger || this.currentPassenger.state !== 'riding') return false;
    if (state.speed > 10) {
      showMessage('⚠ 停車してから降ろしてください', 2000);
      return false;
    }

    const distTraveled = state.distance - this.pickupDistance;
    const fare = this._calculateFare(distTraveled);
    const hasTip = Math.random() < this.currentPassenger.type.tipChance;
    const tip = hasTip ? Math.floor(fare * (0.1 + Math.random() * 0.15)) : 0;
    const total = fare + tip;

    const arriving = this._randomFrom(this.currentPassenger.type.arriving);
    let msg = `<span class="passenger-name">${this.currentPassenger.type.icon} ${this.currentPassenger.type.name}</span>「${arriving}」<br>運賃: ¥${fare.toLocaleString()}`;
    if (tip > 0) msg += ` (+チップ ¥${tip.toLocaleString()})`;

    showMessage(msg, 5000);

    this.totalEarnings += total;
    this.tripsCompleted++;
    this.currentPassenger = null;
    return { fare, tip, total };
  }

  _arriveAtDestination(state, showMessage) {
    showMessage('📍 目的地付近です。[SPACE]で降車させてください。', 0);
    this.currentPassenger.state = 'riding'; // keep until manual drop
  }

  _showRidingDialogue(showMessage) {
    if (!this.currentPassenger) return;
    const lines = this.currentPassenger.type.riding;
    const line = lines[this.currentDialogueIndex % lines.length];
    this.currentDialogueIndex++;

    showMessage(
      `<span class="passenger-name">${this.currentPassenger.type.icon} ${this.currentPassenger.type.name}</span>「${line}」`,
      4000
    );
  }

  _calculateFare(distance) {
    // 初乗り500円 + 距離加算
    return Math.floor(this.fareBase + distance * this.farePerDistance / 100) ;
  }

  getRemainingDistance(state) {
    if (!this.currentPassenger) return null;
    const distTraveled = state.distance - this.pickupDistance;
    return Math.max(0, this.targetDistance - distTraveled);
  }

  getCurrentFare(state) {
    if (!this.currentPassenger) return 0;
    const distTraveled = state.distance - this.pickupDistance;
    return this._calculateFare(distTraveled);
  }

  _randomFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
}
