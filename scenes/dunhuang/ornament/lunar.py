"""Three running hares with a single triangular set of ears and four ranks of petals."""
from math import sin,cos,pi

from .pen import (INK,DARK,BLUE,STONE,TEAL,MINT,FOAM,CLAY,RUST,CORAL,GOLD,LIGHT,
                  ROSE,IVORY,PARCHMENT,UMBER,TAU,polar,rosette,sheet,mineral)


def ring(p,r,n,radius,colour,offset=0):
    for i in range(n):
        p.dot(*polar(r,TAU*(i+offset)/n),radius,colour)


def hare(q):
    # The nose points in the direction of travel. Two paws reach, the hind feet trail.
    p=q.frame(scale=.91)
    p.dot(76,-145,17,IVORY,INK,4)
    p.line([(65,-151),(66,-159,79,-158,84,-151)],GOLD,3)
    p.shape([(88,-145),(76,-166,54,-177,35,-181),
             (19,-184,5,-209,-3,-198),(-8,-185,2,-177,23,-168),
             (38,-159,63,-130,73,-115)],PARCHMENT,INK,4.3)
    p.shape([(90,-114),(66,-132,26,-151,8,-152),
             (-4,-151,-21,-147,-23,-140),(-24,-133,-9,-130,9,-130),
             (26,-124,51,-104,67,-90)],IVORY,INK,3.8)
    p.shape([(126,-41),(144,-9,156,29,153,52),(145,80,125,99,131,103),
             (140,110,157,90,162,78),(177,44,182,18,169,-25),
             (169,-35,151,-65,151,-65)],PARCHMENT,INK,4)
    p.shape([(106,-17),(102,-39,98,-58,79,-74),
             (57,-96,51,-132,79,-146),(111,-164,168,-129,190,-82),
             (207,-51,202,11,186,34),(180,45,169,47,166,36),
             (163,26,169,13,161,-6),(154,-17,134,-22,128,-16)],
             IVORY,INK,5)
    p.shape([(126,-82),(155,-84,170,-47,176,-11),
             (189,-61,155,-104,119,-118),(140,-112,147,-98,126,-82)],PARCHMENT,None)
    p.line([(92,-81),(63,-98,62,-136,91,-139),(120,-143,145,-125,134,-105),
            (121,-83,100,-102,113,-111)],UMBER,3.8)
    p.line([(138,-23),(141,-39,152,-47,145,-58)],UMBER,3)
    p.line([(185,4),(188,-32,174,-72,157,-88)],GOLD,3)
    p.shape([(141,-7),(152,24,128,46,110,71),
             (106,77,108,92,100,92),(86,91,90,67,94,60),
             (107,40,113,22,111,9)],IVORY,INK,3.5)
    p.shape([(96,-25),(107,-39,132,-35,141,-22),
             (159,1,143,22,125,31),(116,36,100,50,89,37),
             (81,27,74,1,78,-11),(80,-17,83,-21,96,-25)],IVORY,INK,4.5)
    p.oval(101,11,7.3,9.1,INK,GOLD,1.6)
    p.dot(99,13,2.2,IVORY)
    p.dot(94,36,4.2,RUST)
    p.line([(98,38),(112,26,116,25,125,27)],UMBER,2.7)
    p.line([(93,23),(77,25),(69,28)],IVORY,1.6)
    p.line([(96,26),(82,32),(74,39)],IVORY,1.5)
    p.line([(128,-32),(137,-36,145,-30,149,-26)],INK,4.7)


def seal(p):
    p.dot(0,0,237,CLAY,INK,6)
    p.dot(0,0,228,TEAL,LIGHT,5)
    p.dot(0,0,213,DARK,MINT,4)
    p.dot(0,0,196,'#325958',INK,3)
    ring(p,220,66,3.3,IVORY)
    for i in range(3):
        q=p.frame(angle=-pi/2+i*TAU/3)
        # Flame-like wisps behind the feet.
        q.line([(-15,-175),(-59,-179,-74,-164,-70,-149),
                (-65,-142,-55,-143,-54,-151)],MINT,4.5)
        q.line([(157,76),(127,131,91,134,81,121),
                (74,106,95,97,99,112)],MINT,3.4)
        q.dot(58,75,4.2,FOAM)
        q.dot(64,84,2.6,FOAM)
        hare(q)
    # One long lens-shaped ear per edge. Both neighbours share its ends.
    for i in range(3):
        q=p.frame(angle=-pi/2+i*TAU/3)
        a,b=(85.,0.),(-42.5,73.612)
        def point(t,v):
            return (a[0]+t*(b[0]-a[0])+.5*v,a[1]+t*(b[1]-a[1])+.8660254*v)
        for r,fill,edge,w in ((14.,IVORY,INK,4.1),(7.,ROSE,UMBER,1.6)):
            loop=[point(j/24,d*r*sin(pi*j/24)**.73) for d,js in
                  ((1,range(25)),(-1,range(23,0,-1))) for j in js]
            q.shape(loop,fill,edge,w)
    rosette(p,20,GOLD,INK,IVORY,6)


def petals(p):
    p.dot(0,0,532,BLUE,LIGHT,5)
    for j,(start,tip,half,body,ink,vein) in enumerate((
            (315,516,178,'#a3b69a',BLUE,TEAL),
            (300,456,141,CORAL,RUST,IVORY),
            (236,387,127,FOAM,TEAL,BLUE),
            (195,310,97,STONE,DARK,LIGHT))):
        length=tip-start
        for i in range(8):
            a=(i+j*.5)*TAU/8
            q=p.frame(angle=a)
            def point(t,u):
                return (start+length*t,half*u)
            loop=[point(.02,0),point(.21,-.89),(*point(.55,-1.03),*point(.86,-.51),*point(.89,-.27)),
                  point(1.,0),point(.89,.27),(*point(.86,.51),*point(.55,1.03),*point(.21,.89))]
            q.shape(loop,body,INK,5)
            q.line([point(.22,-.84),(*point(.68,-.87),*point(.79,-.37),*point(.944,0)),
                    (*point(.79,.37),*point(.68,.87),*point(.22,.84))],ink,5)
            q.shape([point(.24,0),(*point(.36,-.53),*point(.67,-.39),*point(.88,0)),
                     (*point(.73,.24),*point(.57,.56),*point(.24,0))],ink,GOLD,3)
            for side in (-1,1):
                q.line([point(.36,.58*side),(*point(.51,.65*side),*point(.79,.27*side),
                                                   *point(.85,.105*side))],vein,2.8)
            q.shape([point(.33,0),(*point(.42,-.19),*point(.65,-.18),*point(.79,0)),
                     (*point(.63,.15),*point(.44,.16),*point(.33,0))],vein,None)
            q.dot(*point(.51,0),5.,GOLD,INK,2.)
            for side in (-1,1):
                q.dot(*point(.382,side*.441),3.37,IVORY)
    seal(p)


def dancer(q,colour,robe):
    """Profile in long court dress, reaching into the next arc of the frieze."""
    # Cloud, nimbus and the far arm.
    q.dot(101,-34,47,colour,INK,4)
    q.dot(101,-34,42,TEAL,LIGHT,3)
    for j in range(18):
        q.dot(101+35*cos(j*TAU/18),-34+35*sin(j*TAU/18),1.9,IVORY)
    q.shape([(63,6),(106,-25,155,-1,181,-37),(185,-43,198,-57,202,-50),
             (204,-45,194,-37,199,-32),(176,3,133,9,90,18)],PARCHMENT,INK,3)
    q.line([(64,18),(8,-76,-91,-99,-139,-51),
            (-187,-5,-201,-14,-222,-39)],INK,16)
    q.line([(64,18),(8,-76,-91,-99,-139,-51),
            (-187,-5,-201,-14,-222,-39)],GOLD,9)
    q.shape([(-103,5),(-120,-6,-147,-24,-154,-31),
             (-155,-37,-155,-55,-165,-52),(-177,-44,-169,-21,-162,-13),
             (-150,-3,-121,20,-106,20)],IVORY,INK,3)
    q.shape([(-91,22),(-125,26,-157,18,-175,24),
             (-190,31,-205,40,-188,40),(-156,32,-130,52,-100,41)],PARCHMENT,INK,3)
    q.shape([(38,34),(8,59,-12,91,-68,46),
             (-103,15,-111,8,-149,-12),(-127,-25,-115,-28,-100,-12),
             (-120,-32,-100,-42,-84,-27),(-70,-47,-45,-41,-31,-19),
             (-5,-15,0,13,29,7)],robe,INK,4)
    for i in range(4):
        q.line([(19,22+i*4),(-18,38+i*11,-25,-40+i*31,-108+i*7,-21+i*19)],
               (MINT,LIGHT,FOAM,DARK)[i],3.4)
    q.shape([(21,24),(37,5,47,-21,82,-14),(104,-17,113,17,83,32),
             (51,58,44,57,16,43)],colour,INK,3)
    q.line([(26,19),(31,32,44,36,56,35)],GOLD,7)
    q.line([(43,4),(56,22,79,27,91,18)],IVORY,3)
    q.oval(95,-14,12,18,IVORY,INK,2)
    q.shape([(86,-37),(100,-66,121,-47,120,-36),(124,-28),(120,-26),
             (115,-14,112,-10,99,-18),(89,-24,85,-29,86,-37)],IVORY,INK,3)
    q.shape([(90,-19),(73,-24,78,-42,83,-48),
             (87,-66,111,-60,116,-51),(98,-42,97,-45,94,-35)],INK)
    q.oval(84,-62,12,14,INK,GOLD,2)
    q.line([(81,-45),(86,-56,105,-55,115,-48)],LIGHT,4)
    q.line([(103,-32),(110,-29,111,-31,115,-32)],INK,2)
    q.dot(114,-23,1.6,CLAY)
    q.dot(92,-24,4,LIGHT,INK)
    q.shape([(69,15),(73,6,91,12,96,18),(112,44,139,51,162,47),
             (168,44,184,36,187,41),(188,51,175,56,163,58),
             (121,67,78,45,69,28)],IVORY,INK,3)
    q.line([(152,47),(156,62)],GOLD,4)
    q.line([(66,11),(65,25,71,31,88,36)],robe,12)
    q.shape([(64,30),(9,152,-76,3,-164,74),(-190,91,-219,77,-234,63),
             (-193,79,-182,67,-165,60),(-78,-5,-3,133,61,14)],colour,LIGHT,3)
    q.line([(65,24),(34,86,-42,98,-85,67)],IVORY,2)
    q.line([(-19,-45),(-75,-95,-122,-65,-108,-54),(-85,-38,-78,-55,-93,-56)],PARCHMENT,3)
    rosette(q.frame(206,-7),13,IVORY,CLAY)


def edge(q):
    """One side of a square of ochre and turquoise lozenges."""
    q.line([(-915,-907),(915,-907)],TEAL,116)
    q.line([(-930,-854),(930,-854)],LIGHT,5)
    q.line([(-928,-959),(928,-959)],INK,7)
    for i in range(19):
        x=(i-9)*96
        d=q.frame(x,-906)
        d.shape([(-51,0),(0,-48),(51,0),(0,48)],CLAY if i%2 else DARK,IVORY,3)
        d.shape([(-39,0),(0,-37),(39,0),(0,37)],BLUE if i%2 else TEAL,GOLD,3)
        rosette(d,28,FOAM if i%2 else IVORY,INK,CLAY)
        for side in (-1,1):
            d.dot(48,side*33,6.5,GOLD,INK,2.2)
    for y in (-834,-977):
        for i in range(64):
            x=(i-31.5)*30.5
            q.dot(x,y,6.6,PARCHMENT,INK,2)
            q.dot(x,y,2.3,CLAY)
    for i in range(31):
        x=(i-15)*64
        q.shape([(x-32,-994),(x,-1017),(x+32,-994)],MINT,INK,2.4)


def ceiling(width=2048,*,weather=True):
    canvas,base=sheet(2048,2048,INK)
    p=base.frame(1024,1024)
    for radius,colour,edge_col,size in ((1014,CLAY,GOLD,6),(989,DARK,INK,8),(962,RUST,LIGHT,4),
                                       (848,TEAL,IVORY,4),(823,CLAY,GOLD,5),(809,BLUE,INK,4),
                                       (798,'#1c393e',MINT,6)):
        p.square(radius,colour,edge_col,size)
    for j in range(4):
        q=p.frame(angle=j*pi/2)
        edge(q)
        for x in (-1,1):
            t=q.frame(676*x,-676,angle=.48)
            rosette(t,98,FOAM,INK,CLAY,12)
            rosette(t,58,CLAY,RUST,LIGHT,8)
        for sign in (-1,1):
            s=q.frame(flip=sign>0)
            s.line([(-37,-775),(-344,-787,-602,-760,-546,-665),
                    (-503,-603,-432,-679,-466,-700),(-514,-735,-531,-677,-491,-682)],GOLD,5.)
            s.line([(-781,-519),(-777,-579,-729,-628,-683,-597),
                    (-625,-555,-734,-512,-713,-567)],MINT,4.)
            rosette(s.frame(-559,-742),33,CORAL,INK,FOAM)
            rosette(s.frame(-755,-522),28,CORAL,INK,IVORY)
    for r,c in ((781,INK),(774,LIGHT),(766,TEAL),(737,BLUE),(730,DARK)):
        p.dot(0,0,r,c)
    ring(p,752,142,6,IVORY)
    for j in range(8):
        s=p.frame(angle=TAU*j/8)
        dancer(s.frame(0,-634,scale=.937),CLAY if j%2==0 else CORAL,
               TEAL if j%2==0 else STONE)
        s.line([(154,-563),(195,-576,246,-538,217,-514),
                (196,-501,175,-520,192,-531)],MINT,4)
        s.dot(152,-568,5,LIGHT)
    p.dot(0,0,549,TEAL,INK,6)
    ring(p,540,140,3.6,GOLD)
    petals(p)
    return mineral(canvas,width,4070,wear=.887) if weather else canvas.resize((width,width))
