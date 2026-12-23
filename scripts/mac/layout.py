import sys
from ds_store import DSStore
with DSStore.open(sys.argv[1],'w+') as d:
    d['.']['vSrn']=('long',1)
    d['.']['bwsp']={'ShowStatusBar':False,'ShowSidebar':False,'ShowToolbar':False,'ShowTabView':False,'ShowPathbar':False,'ContainerShowSidebar':False,'WindowBounds':'{{420, 260}, {560, 380}}'}
    d['.']['icvp']={'viewOptionsVersion':1,'backgroundType':0,'backgroundColorRed':1.0,'backgroundColorGreen':1.0,'backgroundColorBlue':1.0,'gridOffsetX':0.0,'gridOffsetY':0.0,'gridSpacing':100.0,'arrangeBy':'none','showIconPreview':True,'showItemInfo':False,'labelOnBottom':True,'textSize':13.0,'iconSize':112.0,'scrollPositionX':0.0,'scrollPositionY':0.0}
    d['.']['icvl']=(b'type',b'icnv')
    d[sys.argv[2] + '.app']['Iloc']=(160,170); d['Applications']['Iloc']=(400,170)
