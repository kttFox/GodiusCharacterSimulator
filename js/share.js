//	フォーム初期値（デフォルト）連想配列
//	※共有URLへ出力するか否かの判定基準となる固定値。
//	　現在のフォーム状態に依存させないため定数として保持する。
//	　値を変更した場合は既存の共有URLの解釈が変わる点に注意すること。
var ShareDefaultValue = {
	"lv"		: "1",
	"hp"		: "",
	"mp"		: "",
	"sp"		: "",
	"str"		: "15",
	"int"		: "6",
	"dex"		: "6",
	"agr"		: "6",
	"vit"		: "15",
	"men"		: "15",
	"balance"	: "",
	"weapon"	: "0",
	"weaponp"	: "0",
	"armor"		: "0",
	"armorp"	: "0",
	"shoes"		: "0",
	"shoesp"	: "0",
	"shield"	: "0",
	"ring1"		: "0",
	"ring2"		: "0",
	"necklace"	: "0"
};

//	共有機能初期化済みフラグ
//	※初期化前のURL書き換えを抑止するために使用する。
var ShareInitialized = false;

//	共有対象スカラー項目定義（キー名：フォーム項目名）
var SHARE_SCALAR_KEYS = [
	"lv", "hp", "mp", "sp",
	"str", "int", "dex", "agr", "vit", "men",
	"balance",
	"weapon", "weaponp", "armor", "armorp", "shoes", "shoesp",
	"shield", "ring1", "ring2", "necklace"
];

//	共有対象チェックボックス群定義（キー名：フォーム項目名）
//	※スキル名と重複するキー名は使用しないこと。
var SHARE_GROUP_KEYS = {
	"火炎"		: "fire",
	"冷凍"		: "ice",
	"援護魔法"	: "magical",
	"聖魔法"	: "holy",
	"戦技"		: "warrior",
	"剣技"		: "gladiator",
	"強化"		: "doping"
};

//	チェックボックス群の旧キー名定義（現キー名：旧キー名）
//	※旧データはスキル「援護」「聖」と同名のキーで保持している。
var SHARE_LEGACY_GROUP_KEYS = {
	"援護魔法"	: "援護",
	"聖魔法"	: "聖"
};

//	課金衣装の共有キー名
var SHARE_COSTUME_KEY = "課金衣装";

//	課金衣装の増加率（％）
//	※今後10％・15％の衣装が追加されることを見越し、
//	　チェック状態ではなく増加率そのものを共有値とする。
var SHARE_COSTUME_RATE = 5;

//------------------------------------------------------------------------------
//	関数名		：	共有機能初期化処理
//	機能説明	：	フォームの初期値を保持し、URLからの復元を行う。
//	パラメータ	：	なし
//	戻り値		：	なし
//	備考		：	body onload から FormReset() の後に呼び出すこと
//------------------------------------------------------------------------------
function InitShare()
{
	//	URLからの復元
	//	※URLにパラメータがない場合は、非表示中に退避した状態から復元する（F5対策）
	if( LoadFromUrlText( location.href ) == false ){
		try {
			var Saved = sessionStorage.getItem( HideUrlParamSessionKey );
			if( Saved ){
				LoadFromUrlText( "#d=" + Saved );
			}
		} catch( e ) {
			;
		}
	}

	//	初期化完了（以降のURL書き換えを許可）
	ShareInitialized = true;

	//	URLパラメータ非表示設定の反映
	InitHideUrlParam();
	UpdateShareUrl();
}
//------------------------------------------------------------------------------
//	関数名		：	現職業スキル名取得処理
//	機能説明	：	現在の主職業／副業のスキル名一覧を取得する。
//	パラメータ	：	なし
//	戻り値		：	スキル名配列（[0]がskill1に対応）
//	備考		：	なし
//------------------------------------------------------------------------------
function GetShareSkillNames()
{
	var Names = new Array();
	var JobPair = document.chara.job.value + document.chara.sidejob.value;
	var SkillTable = new Array();

	//	スキルテーブル取得
	GetSkillTable( SkillTable );

	//	職業分ループ
	for( var i = 0; i < SkillTable.length; ++i ){
		if( JobPair == SkillTable[i][0] ){
			//	スキル分ループ（空白パディングを削除して設定）
			for( var j = 1; SkillTable[i][j] != "　　　　"; ++j ){
				Names.push( SkillTable[i][j].split( "　" )[0] );
			}
			break;
		}
	}
	return Names;
}
//------------------------------------------------------------------------------
//	関数名		：	チェックボックス群１０進数化処理
//	機能説明	：	チェックボックス群のチェック状態を１０進数値へ変換する。
//	パラメータ	：	Elements	チェックボックス群
//	戻り値		：	１０進数値
//	備考		：	左（[0]番目）の項目からビット値1、2、4、…を割り当てる。
//------------------------------------------------------------------------------
function GroupToDecimal( Elements )
{
	var Decimal = 0;
	var aElements = ToElementArray( Elements );
	for( var i = 0; i < aElements.length; ++i ){
		if( aElements[i].checked ){
			Decimal += ( 1 << i );
		}
	}
	return Decimal;
}
//------------------------------------------------------------------------------
//	関数名		：	選択肢存在判定処理
//	機能説明	：	セレクトボックスに指定値の選択肢が存在するか判定する。
//	パラメータ	：	Select	セレクトボックス
//					Value	値
//	戻り値		：	true：存在する／false：存在しない
//	備考		：	なし
//------------------------------------------------------------------------------
function HasSelectOption( Select, Value )
{
	for( var i = 0; i < Select.options.length; ++i ){
		if( Select.options[i].value == String( Value ) ){
			return true;
		}
	}
	return false;
}
//------------------------------------------------------------------------------
//	関数名		：	旧形式重複キー振り分け処理
//	機能説明	：	旧データでスキルと魔法が同名キーとなっている値を
//					現キー名へ振り分ける。
//	パラメータ	：	Map			キー：値配列（出現順）の連想配列
//					SkillNames	現職業のスキル名配列
//	戻り値		：	なし
//	備考		：	旧データの出力順はスキル→魔法のため、２つある場合は
//					先頭をスキル、末尾を魔法とする。
//					１つのみの場合は、スキルLvとして有効な値ならスキル、
//					それ以外は魔法として扱う。
//------------------------------------------------------------------------------
function ResolveLegacyGroupKeys( Map, SkillNames )
{
	for( var Key in SHARE_LEGACY_GROUP_KEYS ){
		var Legacy = SHARE_LEGACY_GROUP_KEYS[ Key ];
		var Values = Map[ Legacy ];

		//	現キー名がある（新形式）、または旧キー名がない場合は処理しない
		if( Map[ Key ] != undefined || Values == undefined ){
			continue;
		}

		if( Values.length >= 2 ){
			Map[ Key ] = [ Values[ Values.length - 1 ] ];
			Map[ Legacy ] = [ Values[0] ];
		} else {
			var Index = SkillNames.indexOf( Legacy );
			if( Index < 0 || !HasSelectOption( document.chara[ "skill" + ( Index + 1 ) ], Values[0] ) ){
				Map[ Key ] = Values;
				delete Map[ Legacy ];
			}
		}
	}
}
//------------------------------------------------------------------------------
//	関数名		：	共有パラメータ作成処理
//	機能説明	：	フォームの値のうち初期値と異なる項目のみを
//					キー:値 形式の配列として作成する。
//	パラメータ	：	なし
//	戻り値		：	キー:値 文字列の配列
//	備考		：	形式：キー:値,キー:値,...
//					例　：戦錬,lv:50,str:15,暗殺:25,火炎:1011
//					先頭に職業＋副業（例：戦錬）を常に出力する。
//					スキルはスキル名をキーとし、魔法等は２進数で表す。
//------------------------------------------------------------------------------
function BuildSharePairs()
{
	var Pairs = new Array();
	var i;

	//	職業＋副業（常に出力、例：戦錬）
	Pairs.push( document.chara.job.value + document.chara.sidejob.value );

	//	スカラー項目（初期値と異なる場合のみ）
	for( i = 0; i < SHARE_SCALAR_KEYS.length; ++i ){
		var Name = SHARE_SCALAR_KEYS[i];
		if( !document.chara[ Name ] ){
			continue;
		}
		var Value = String( document.chara[ Name ].value );
		if( Value != ShareDefaultValue[ Name ] ){
			Pairs.push( Name + ":" + Value );
		}
	}

	//	スキル項目（スキル名をキーとし、Lv1（初期値）以外のみ）
	var SkillNames = GetShareSkillNames();
	for( i = 0; i < SkillNames.length; ++i ){
		var Skill = document.chara[ "skill" + ( i + 1 ) ];
		if( Skill && !Skill.disabled && String( Skill.value ) != "1" ){
			Pairs.push( SkillNames[i] + ":" + Skill.value );
		}
	}

	//	チェックボックス群（１つでもチェックがある場合のみ設定）
	//	左の項目からビット値1、2、4、…とし、１０進数で出力する
	for( var Key in SHARE_GROUP_KEYS ){
		var Elements = document.chara[ SHARE_GROUP_KEYS[ Key ] ];
		if( !Elements ){
			continue;
		}
		var Decimal = GroupToDecimal( Elements );
		if( Decimal > 0 ){
			Pairs.push( Key + ":" + Decimal );
		}
	}

	//	課金衣装（増加率（％）を出力する。例：課金衣装:5）
	if( document.chara[ "costume" ] && document.chara[ "costume" ].checked ){
		Pairs.push( SHARE_COSTUME_KEY + ":" + SHARE_COSTUME_RATE );
	}

	return Pairs;
}
//------------------------------------------------------------------------------
//	関数名		：	共有URLリアルタイム更新処理
//	機能説明	：	フォームの現在値をアドレスバーのURL（ハッシュ部）へ反映する。
//	パラメータ	：	なし
//	戻り値		：	なし
//	備考		：	履歴を汚さないよう replaceState を使用する。
//					UpdateRealtimeAll から呼び出される。
//------------------------------------------------------------------------------
function UpdateShareUrl()
{
	//	初期化前は処理しない
	//	※URLからの復元前にハッシュ部を上書きしないようにするため。
	if( !ShareInitialized ){
		return;
	}

	//	URLパラメータ非表示の場合はハッシュ部を消去する
	if( IsHideUrlParam() ){
		//	F5で消えないよう、現在の状態を sessionStorage へ退避する
		try {
			sessionStorage.setItem( HideUrlParamSessionKey, BuildSharePairs().join( "," ) );
		} catch( e ) {
			;
		}
		if( history.replaceState ){
			history.replaceState( null, "", location.pathname + location.search );
		}
		return;
	}

	try {
		sessionStorage.removeItem( HideUrlParamSessionKey );
	} catch( e ) {
		;
	}

	var Hash = "#d=" + BuildSharePairs().join( "," );
	if( history.replaceState ){
		history.replaceState( null, "", location.pathname + location.search + Hash );
	} else {
		location.hash = Hash.substr( 1 );
	}
}
//------------------------------------------------------------------------------
//	URLパラメータ非表示設定
//------------------------------------------------------------------------------
var HideUrlParamKey = "godichara_hideurlparam";	//	URLパラメータ非表示設定保存キー
var HideUrlParamSessionKey = "godichara_hiddenstate";	//	非表示中の状態退避キー（sessionStorage）

//------------------------------------------------------------------------------
//	関数名		：	URLパラメータ非表示設定取得処理
//	戻り値		：	true：非表示／false：表示
//------------------------------------------------------------------------------
function IsHideUrlParam()
{
	try {
		return ( localStorage.getItem( HideUrlParamKey ) == "1" );
	} catch( e ) {
		return false;
	}
}
//------------------------------------------------------------------------------
//	関数名		：	URLパラメータ非表示切り替え処理
//	機能説明	：	チェックボックスの状態を保存し、アドレスバーへ反映する。
//------------------------------------------------------------------------------
function ToggleHideUrlParam()
{
	var Check = document.getElementById( "hideurlparam" );
	if( !Check ){
		return;
	}
	try {
		if( !Check.checked ){
			localStorage.setItem( HideUrlParamKey, "1" );
		} else {
			localStorage.removeItem( HideUrlParamKey );
		}
	} catch( e ) {
		;
	}
	UpdateShareUrl();
}
//------------------------------------------------------------------------------
//	関数名		：	URLパラメータ非表示初期化処理
//	機能説明	：	保存された設定をチェックボックスへ反映する。
//	備考		：	InitShare から呼び出す。
//------------------------------------------------------------------------------
function InitHideUrlParam()
{
	var Check = document.getElementById( "hideurlparam" );
	if( Check ){
		Check.checked = !IsHideUrlParam();
	}
}
//------------------------------------------------------------------------------
//	関数名		：	共有URL基底部取得処理
//	機能説明	：	現在のURLからハッシュ部と表示切り替え用パラメータを除いた文字列を返す。
//	パラメータ	：	なし
//	戻り値		：	共有URLの基底部（ハッシュ無し）
//	備考		：	?pc / ?sp は表示確認用のデバッグ指定なので共有URLには含めない。
//------------------------------------------------------------------------------
function BuildShareBaseUrl()
{
	var Params = location.search.replace( /^\?/, "" ).split( "&" ).filter( function( v ){
		return v != "" && /^(sp|pc)(=|$)/.test( v ) == false;
	} );

	return location.origin + location.pathname + ( Params.length ? "?" + Params.join( "&" ) : "" );
}
//------------------------------------------------------------------------------
//	関数名		：	共有URL発行処理
//	機能説明	：	フォームの現在値から共有URLを生成し、クリップボードへコピーする。
//	パラメータ	：	なし
//	戻り値		：	なし
//	備考		：	なし
//------------------------------------------------------------------------------
function CreateShareUrl()
{
	//	共有URL生成（ハッシュ部へ格納）
	var Url = BuildShareBaseUrl() + "#d=" + BuildSharePairs().join( "," );

	//	クリップボードへコピー
	if( navigator.clipboard && navigator.clipboard.writeText ){
		navigator.clipboard.writeText( Url ).then(
			function(){ alert( "共有URLをクリップボードにコピーしました。\n" ); },
			function(){ prompt( "共有URLをコピーしてください。", Url ); }
		);
	} else {
		prompt( "共有URLをコピーしてください。", Url );
	}

	//	アドレスバーにも反映
	UpdateShareUrl();
}
//------------------------------------------------------------------------------
//	関数名		：	共有URL読み込み処理
//	機能説明	：	URL（ハッシュ部）の値を解析し、フォームへ設定する。
//	パラメータ	：	なし
//	戻り値		：	なし
//	備考		：	なし
//------------------------------------------------------------------------------
function LoadFromUrl()
{
	//	共有URL文字列読み込み処理（現在のURL）
	LoadFromUrlText( location.href );
}
//------------------------------------------------------------------------------
//	関数名		：	共有URL入力読み込み処理
//	機能説明	：	入力ダイアログで共有URLを受け取り、フォームへ設定する。
//	パラメータ	：	なし
//	戻り値		：	なし
//	備考		：	「URLからロード」ボタンから呼び出す。
//------------------------------------------------------------------------------
function LoadFromUrlInput()
{
	var Text = prompt( "共有URLを入力してください。\n", "" );

	//	キャンセル・空文字の場合
	if( Text == null || Text.replace( /^\s+|\s+$/g, "" ) == "" ){
		return;
	}

	//	共有URL文字列読み込み処理
	if( LoadFromUrlText( Text ) == false ){
		alert( "共有URLの形式が正しくありません。\n" );
	}
}
//------------------------------------------------------------------------------
//	関数名		：	共有URL文字列読み込み処理
//	機能説明	：	共有URL文字列のハッシュ部を解析し、フォームへ設定する。
//	パラメータ	：	Text	共有URL文字列（ハッシュ部のみでも可）
//	戻り値		：	true：設定した／false：ハッシュ部なし
//	備考		：	なし
//------------------------------------------------------------------------------
function LoadFromUrlText( Text )
{
	//	ハッシュ部の抽出・検査
	var Pos = String( Text ).indexOf( "#d=" );
	if( Pos < 0 ){
		return false;
	}
	var Hash = String( Text ).substr( Pos ).replace( /^\s+|\s+$/g, "" );

	try {
		//	キー:値 の組を連想配列へ解析（ブラウザによる%エンコードを考慮）
		//	※旧データは同名キーが重複するため、値を出現順に配列で保持する
		var MultiMap = {};
		var JobPair = "";
		var Pairs = Hash.substr( 3 ).split( "," );
		for( var i = 0; i < Pairs.length; ++i ){
			var Item = decodeURIComponent( Pairs[i] );
			var Pos = Item.indexOf( ":" );

			//	コロンなしの項目は職業＋副業（例：戦錬）
			if( Pos <= 0 ){
				JobPair = Item;
				continue;
			}
			var Key = Item.substr( 0, Pos );
			if( MultiMap[ Key ] == undefined ){
				MultiMap[ Key ] = new Array();
			}
			MultiMap[ Key ].push( Item.substr( Pos + 1 ) );
		}

		//	職業・副業を先に設定し、スキルメニュー等を切り替える
		if( JobPair.length == 2 ){
			document.chara.job.value = JobPair.charAt( 0 );
			document.chara.sidejob.value = JobPair.charAt( 1 );
		}
		ChangeSkillMenuByJob();

		//	旧形式の重複キーを振り分けた上で、キー：値の連想配列へ変換
		var SkillNames = GetShareSkillNames();
		ResolveLegacyGroupKeys( MultiMap, SkillNames );
		var Map = {};
		for( var Key in MultiMap ){
			Map[ Key ] = MultiMap[ Key ][ MultiMap[ Key ].length - 1 ];
		}

		//	スカラー項目の設定
		for( var i = 0; i < SHARE_SCALAR_KEYS.length; ++i ){
			var Name = SHARE_SCALAR_KEYS[i];
			if( Map[ Name ] != undefined && document.chara[ Name ] ){
				document.chara[ Name ].value = Map[ Name ];
			}
		}

		//	スキル項目の設定（スキル名からskill番号を特定）
		//	※旧データは「歌」を「呪文」で保持しているため読み替える
		//	※選択肢にない値（空欄含む）の場合はLv1とする
		for( var i = 0; i < SkillNames.length; ++i ){
			var SkillValue = Map[ SkillNames[i] ];
			if( SkillValue == undefined && SkillNames[i] == "歌" ){
				SkillValue = Map[ "呪文" ];
			}
			if( SkillValue != undefined ){
				var Skill = document.chara[ "skill" + ( i + 1 ) ];
				Skill.value = HasSelectOption( Skill, SkillValue ) ? SkillValue : "1";
			}
		}

		//	チェックボックス群の設定（１０進数から復元）
		//	左の項目からビット値1、2、4、…に対応する
		for( var Key in SHARE_GROUP_KEYS ){
			if( Map[ Key ] == undefined ){
				continue;
			}
			var aElements = ToElementArray( document.chara[ SHARE_GROUP_KEYS[ Key ] ] );

			var Decimal = Number( Map[ Key ] );
			if( isNaN( Decimal ) ){
				continue;
			}

			for( var i = 0; i < aElements.length; ++i ){
				aElements[i].checked = ( ( Decimal >> i ) & 1 ) == 1;
			}
		}

		//	課金衣装の設定
		//	※旧データはビット値１で保持しているため、値によらず
		//	　キーが存在すればON（５％）として扱う。
		if( Map[ SHARE_COSTUME_KEY ] != undefined && document.chara[ "costume" ] ){
			document.chara[ "costume" ].checked = true;
		}

		//	リアルタイム表示更新
		if( typeof UpdateRealtimeAll == "function" ){
			UpdateRealtimeAll();
		}
	} catch( e ) {
		alert( "共有URLの読み込みに失敗しました。\n" );
		return false;
	}
	return true;
}
