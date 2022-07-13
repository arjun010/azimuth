(function (){
    dashGuide = {};

    let keys = {};
    window.addEventListener("keydown",
        function(e){
            keys[e.key] = true;
            checkCombinations(e);

            // displayActiveKeys();
        },
        false);

    window.addEventListener('keyup',
        function(e){
            displayActiveKeys();

            keys[e.key] = false;
        },
        false);


    function displayActiveKeys(){
        let activeKeys = [];
        for(let key in keys){
            if(keys[key]){
                activeKeys.push(key);
            }
        }
        console.log(activeKeys.join(","));
        $("#keyboard_input").html(activeKeys.join(", "));

        // if(activeKeys.indexOf("Shift")!==-1){
            let directionKeys = ["W","w","A","a","S","s","D","d"];
            for(let directionKey of directionKeys){
                if(activeKeys.indexOf(directionKey)!==-1){
                    let focusElm = document.activeElement,
                        focusBlockContainer = focusElm.closest('.block'),
                        focusBlockContainerId = focusBlockContainer!==null ? focusBlockContainer.id : "",
                        focusBlockId = focusBlockContainerId.split("_container")[0];
                    if(focusBlockId in dashboardSpec['blocks']){
                        let targetBlockContainerId = dashboardSpec['blocks'][focusBlockId]['navMap'][directionKey.toLowerCase()]+"_container";
                        console.log(focusBlockContainerId, targetBlockContainerId);
                        if(targetBlockContainerId!==""){
                            $("#"+targetBlockContainerId).focus();
                        }
                    }
                    break;
                }
            }
        // }

    }


    function checkCombinations(e){
        if(keys["a".charCodeAt(0)] && e.ctrlKey){
            alert("You're not allowed to mark all content!");
            e.preventDefault();
        }
    }


})();